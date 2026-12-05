import { useCallback, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { Award, Lock, Unlock } from "lucide-react"

import * as keygen from "@/keygen"

import * as Schemas from "@/schemas"
import { DistributionStrategy } from "@/types/products"

import { useCreateProduct } from "@/queries/products"
import { useResourceNavigate } from "@/hooks/use-resource-navigate"

import { toast } from "@/lib/toast"

import * as Forms from "@/components/forms"
import * as Products from "@/components/products"
import config from "@/keygen/config"
import { useGetCurrentUser } from "@/queries/users"
import { UserRole } from "@/types/users"
import DocumentationLink from "@/components/documentation-link"
import { BadgeGroup, BadgeGroupItem } from "@/components/badge-group"

interface CreateProductFormProps {
  open: boolean
  bridgeManagedDefault?: boolean
  onOpenChange: (open: boolean) => void
}

export default function CreateProductForm({
  open,
  onOpenChange,
  bridgeManagedDefault = false,
}: CreateProductFormProps) {
  const form = useForm<
    Schemas.Products.CreateFormValues,
    unknown,
    Schemas.Products.CreateValues
  >({
    resolver: zodResolver(Schemas.Products.CreateSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      code: "",
      url: "",
      platforms: [],
      permissions: null,
      metadata: [],
      distributionStrategy: DistributionStrategy.Licensed,
    },
  })

  const createProduct = useCreateProduct()
  const { data: currentUser } = useGetCurrentUser()
  const showBridge =
    import.meta.env.VITE_PORTAL_BRIDGE_PRODUCTS === "true" &&
    config.isCE &&
    (bridgeManagedDefault || currentUser?.attributes.role === UserRole.Admin)
  const [bridgeManaged, setBridgeManaged] = useState(bridgeManagedDefault)
  const navigateToResource = useResourceNavigate()

  const selectedStrategy = useWatch({
    control: form.control,
    name: "distributionStrategy",
  })

  const handleSubmit = useCallback(
    async (values: Schemas.Products.CreateValues) => {
      const product = await createProduct.mutateAsync(
        showBridge && bridgeManaged
          ? {
              ...values,
              metadata: { ...values.metadata, portalBridgeManaged: true },
            }
          : values,
      )
      toast({ message: "已创建产品", variant: "success" })
      await navigateToResource(product)
    },
    [bridgeManaged, createProduct, navigateToResource, showBridge],
  )

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) setBridgeManaged(bridgeManagedDefault)
          onOpenChange(next)
        }}
      >
        <Forms.Layout.Wizard
          onSubmit={handleSubmit}
          isPending={createProduct.isPending}
          description={
            <BadgeGroup prefix="新建产品">
              {selectedStrategy === DistributionStrategy.Licensed && (
                <BadgeGroupItem>
                  <Award />
                  需要授权
                </BadgeGroupItem>
              )}
              {selectedStrategy === DistributionStrategy.Open && (
                <BadgeGroupItem>
                  <Unlock />
                  开放
                </BadgeGroupItem>
              )}
              {selectedStrategy === DistributionStrategy.Closed && (
                <BadgeGroupItem>
                  <Lock />
                  已关闭
                </BadgeGroupItem>
              )}
            </BadgeGroup>
          }
          errorMessage="产品创建失败"
          className="md:h-[52vh]!"
        >
          <Forms.Section.Step
            crumb="发行策略"
            fields={["distributionStrategy"]}
          >
            <Forms.Field.CardSelector title="发行策略">
              <Products.Form.Fields
                schema="create"
                include={["distributionStrategy"]}
              />
            </Forms.Field.CardSelector>

            <DocumentationLink page="products" />
          </Forms.Section.Step>

          <Forms.Section.Step
            crumb="属性"
            fields={["name", "code", "url", "platforms"]}
          >
            <Forms.Field.Title>
              <Products.Form.Fields
                schema="create"
                include={["name"]}
                titleVariant
                fieldVariant="stacking"
                autoFocus="name"
              />
            </Forms.Field.Title>

            <Forms.Section.Card title="产品属性">
              <Forms.Section.Columns>
                <Forms.Section.Column>
                  <Products.Form.Fields
                    schema="create"
                    include={["code", "url"]}
                    fieldVariant="stacking"
                  />
                </Forms.Section.Column>
                <Forms.Section.Column>
                  <Products.Form.Fields
                    schema="create"
                    include={["platforms"]}
                    fieldVariant="stacking"
                  />
                </Forms.Section.Column>
              </Forms.Section.Columns>
            </Forms.Section.Card>

            <DocumentationLink page="products" />
          </Forms.Section.Step>

          {!keygen.config.isCE && (
            <Forms.Section.Step crumb="产品权限" fields={["permissions"]}>
              <Forms.Section.Card title="产品权限">
                <Products.Form.Fields
                  schema="create"
                  include={["permissions"]}
                  fieldVariant="stacking"
                />
              </Forms.Section.Card>

              <DocumentationLink page="products" />
            </Forms.Section.Step>
          )}

          <Forms.Section.Step crumb="附加设置" fields={["metadata"]}>
            <Forms.Section.Card title="附加设置">
              <Products.Form.Fields
                schema="create"
                include={["metadata"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Card>

            {showBridge && (
              <label className="mx-4 my-3 flex min-h-11 items-start gap-3 rounded-xl border border-accent p-3 text-sm">
                <input
                  type="checkbox"
                  className="mt-1 size-4 shrink-0"
                  checked={bridgeManaged}
                  onChange={(event) => setBridgeManaged(event.target.checked)}
                />
                <span>
                  <strong className="block">纳入 Bridge 产品管理</strong>
                  <span className="text-content-muted">
                    登记后在总控查看产品编号、默认资产与卡密关联。
                  </span>
                </span>
              </label>
            )}
            <DocumentationLink page="products" />
          </Forms.Section.Step>
        </Forms.Layout.Wizard>
      </Forms.Container.Dialog>
    </Forms.Provider>
  )
}

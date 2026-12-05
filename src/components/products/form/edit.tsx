import { useCallback, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useParams } from "@tanstack/react-router"

import { Separator } from "@/components/ui/separator"

import * as Schemas from "@/schemas"
import { DistributionStrategy } from "@/types/products"

import { useGetProduct, useUpdateProduct } from "@/queries/products"

import { toast } from "@/lib/toast"
import { recordToMetadataPairs } from "@/schemas/metadata"

import * as keygen from "@/keygen"
import * as Forms from "@/components/forms"
import * as Products from "@/components/products"
import { useGetCurrentUser } from "@/queries/users"
import { UserRole } from "@/types/users"
import BridgeOption from "./bridge-option"

interface EditProductFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function EditProductForm({
  open,
  onOpenChange,
}: EditProductFormProps) {
  const { id } = useParams({ from: "/$accountId/app/products/$id" })
  const { data: product } = useGetProduct(id)
  const { data: user } = useGetCurrentUser()
  const [bridgeOverride, setBridgeOverride] = useState<boolean | null>(null)
  const showBridge =
    product &&
    keygen.config.isCE &&
    import.meta.env.VITE_PORTAL_BRIDGE_PRODUCTS === "true" &&
    user?.attributes.role === UserRole.Admin
  const registered = product?.attributes.metadata?.portalBridgeManaged

  const updateProduct = useUpdateProduct(product?.id ?? "")

  const form = useForm<
    Schemas.Products.UpdateFormValues,
    unknown,
    Schemas.Products.UpdateValues
  >({
    resolver: zodResolver(Schemas.Products.UpdateSchema),
    mode: "onChange",
    values: {
      name: product?.attributes.name,
      code: product?.attributes.code,
      url: product?.attributes.url ?? "",
      distributionStrategy:
        product?.attributes.distributionStrategy ??
        DistributionStrategy.Licensed,
      platforms: product?.attributes.platforms ?? [],
      permissions: product?.attributes.permissions ?? null,
      metadata: recordToMetadataPairs(product?.attributes.metadata),
    },
  })

  const handleSubmit = useCallback(
    async (values: Schemas.Products.UpdateValues) => {
      await updateProduct.mutateAsync(
        showBridge && bridgeOverride !== null
          ? {
              ...values,
              metadata: {
                ...values.metadata,
                portalBridgeManaged: bridgeOverride,
              },
            }
          : values,
      )
      toast({ message: "已更新产品", variant: "success" })
    },
    [bridgeOverride, showBridge, updateProduct],
  )

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) setBridgeOverride(null)
          onOpenChange(next)
        }}
        dialogTitle="编辑产品"
        className="md:w-[min(52rem,calc(100vw-2rem))]"
      >
        <Forms.Layout.Sheet
          title="编辑产品"
          onSubmit={handleSubmit}
          errorMessage="产品更新失败"
          isPending={updateProduct.isPending}
          submitLabel="更新"
          className="md:h-auto! md:max-h-[65dvh]"
        >
          <Forms.Section.Columns title="基本信息">
            <Forms.Section.Column>
              <Products.Form.Fields
                schema="edit"
                include={["code", "name"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Column>
            <Forms.Section.Column>
              <Products.Form.Fields
                schema="edit"
                include={["platforms", "url"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Column>
          </Forms.Section.Columns>

          {showBridge && (
            <BridgeOption
              managed={
                bridgeOverride ?? (registered === true || registered === "true")
              }
              onChange={setBridgeOverride}
            />
          )}
          <Separator className="my-5" />

          <Forms.Section.Columns>
            {!keygen.config.isCE && (
              <Forms.Section.Column>
                <Products.Form.Fields
                  schema="edit"
                  include={["permissions"]}
                  fieldVariant="stacking"
                />
              </Forms.Section.Column>
            )}
            <Forms.Section.Column>
              <Products.Form.Fields
                schema="edit"
                include={["metadata"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Column>
          </Forms.Section.Columns>
        </Forms.Layout.Sheet>
      </Forms.Container.Dialog>
    </Forms.Provider>
  )
}

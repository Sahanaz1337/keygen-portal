import { useCallback } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import * as Schemas from "@/schemas"

import { useCreatePolicy } from "@/queries/policies"

import * as fathom from "@/fathom"

import { toast } from "@/lib/toast"

import * as Forms from "@/components/forms"
import * as Policies from "@/components/policies"
import { Button } from "@/components/ui/button"
import { Notice } from "@/components/notice"

const LICENSING_MODEL_URL = "https://keygen.sh/docs/choosing-a-licensing-model/"

interface PolicyOnboardingFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function PolicyOnboardingForm({
  open,
  onOpenChange,
}: PolicyOnboardingFormProps) {
  const form = useForm<
    Schemas.Policies.CreateFormValues,
    unknown,
    Schemas.Policies.CreateValues
  >({
    resolver: zodResolver(Schemas.Policies.CreateSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      duration: null,
      strict: false,
      product: { id: "" },
    },
  })

  const createPolicy = useCreatePolicy()

  const handleSubmit = useCallback(
    async (values: Schemas.Policies.CreateValues) => {
      await createPolicy.mutateAsync(values)
      toast({ message: "已创建授权策略", variant: "success" })
      fathom.track("onboarding: policy completed")
    },
    [createPolicy],
  )

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Dialog open={open} onOpenChange={onOpenChange}>
        <Forms.Layout.Wizard
          onSubmit={handleSubmit}
          isPending={createPolicy.isPending}
          description="新建授权策略"
          errorMessage="授权策略创建失败"
          submitLabel="提交"
          className="md:h-[56vh]!"
        >
          <Forms.Section.Step
            crumb="授权策略属性"
            fields={["name", "product.id"]}
          >
            <div className="flex flex-col">
              <Notice className="m-4 mb-2 max-w-3xl">
                <Notice.Title>授权策略定义不同卡密的使用规则</Notice.Title>
                <Notice.Description>
                  授权策略可适用于不同产品档位，也可控制具体功能。先创建基础策略，之后可补充高级配置。
                </Notice.Description>
              </Notice>

              <Forms.Field.Title>
                <Policies.Form.Fields
                  schema="create"
                  include={["name"]}
                  titleVariant
                  fieldVariant="stacking"
                  autoFocus="name"
                />
              </Forms.Field.Title>

              <Forms.Section.Card title="授权策略属性">
                <Forms.Section.Columns>
                  <Forms.Section.Column>
                    <Policies.Form.Fields
                      schema="create"
                      include={["product"]}
                      fieldVariant="stacking"
                    />
                    <Notice className="max-w-3xl">
                      <Notice.Description>
                        选择上一步创建的产品。
                      </Notice.Description>
                    </Notice>
                  </Forms.Section.Column>
                  <Forms.Section.Column>
                    <Policies.Form.Fields
                      schema="create"
                      include={["duration"]}
                      fieldVariant="stacking"
                    />
                    <Notice className="max-w-3xl">
                      <Notice.Description>
                        使用此策略的卡密将在指定时长内有效。
                      </Notice.Description>
                    </Notice>
                  </Forms.Section.Column>
                </Forms.Section.Columns>
              </Forms.Section.Card>

              <Notice className="mx-4 max-w-3xl">
                <Notice.Description>
                  参阅指南，了解如何按自己的授权需求设置策略。{" "}
                  <Button
                    asChild
                    size="link"
                    variant="link"
                    className="mt-0.25 h-4 text-xs"
                  >
                    <a
                      href={LICENSING_MODEL_URL}
                      target="_blank"
                      rel="noreferrer"
                    >
                      选择授权模型
                    </a>
                  </Button>
                  .
                </Notice.Description>
              </Notice>
            </div>
          </Forms.Section.Step>
        </Forms.Layout.Wizard>
      </Forms.Container.Dialog>
    </Forms.Provider>
  )
}

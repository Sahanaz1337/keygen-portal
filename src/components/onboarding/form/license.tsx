import { useCallback } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import * as Schemas from "@/schemas"

import { useCreateLicense } from "@/queries/licenses"

import * as fathom from "@/fathom"

import { toast } from "@/lib/toast"

import * as Forms from "@/components/forms"
import * as Licenses from "@/components/licenses"
import { Notice } from "@/components/notice"
import DocumentationLink from "@/components/documentation-link"

interface LicenseOnboardingFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function LicenseOnboardingForm({
  open,
  onOpenChange,
}: LicenseOnboardingFormProps) {
  const form = useForm<
    Schemas.Licenses.CreateFormValues,
    unknown,
    Schemas.Licenses.CreateValues
  >({
    resolver: zodResolver(Schemas.Licenses.CreateSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      key: "",
      policyId: "",
    },
  })

  const createLicense = useCreateLicense()

  const handleSubmit = useCallback(
    async (values: Schemas.Licenses.CreateValues) => {
      await createLicense.mutateAsync(values)
      toast({ message: "已创建卡密", variant: "success" })
      fathom.track("onboarding: license completed")
    },
    [createLicense],
  )

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Dialog open={open} onOpenChange={onOpenChange}>
        <Forms.Layout.Wizard
          onSubmit={handleSubmit}
          isPending={createLicense.isPending}
          description="新建卡密"
          errorMessage="卡密创建失败"
          submitLabel="创建卡密"
          className="md:h-[54vh]!"
        >
          <Forms.Section.Step
            crumb="License attributes"
            fields={["policyId", "name", "key"]}
          >
            <div className="flex flex-col">
              <Notice className="m-4 mb-2 max-w-3xl">
                <Notice.Title>卡密控制产品访问权限</Notice.Title>
                <Notice.Description>
                  Each license resource will implement a policy, which will
                  define the "rules" which that license must follow to remain
                  valid.
                </Notice.Description>
              </Notice>

              <Forms.Field.Title>
                <Licenses.Form.Fields
                  schema="create"
                  include={["name"]}
                  titleVariant
                  fieldVariant="stacking"
                  autoFocus="name"
                />
              </Forms.Field.Title>

              <Forms.Section.Card title="卡密属性">
                <Forms.Section.Columns>
                  <Forms.Section.Column>
                    <Licenses.Form.Fields
                      schema="create"
                      include={["policyId"]}
                      fieldVariant="stacking"
                    />
                    <Notice className="max-w-3xl">
                      <Notice.Description>
                        选择上一步创建的授权策略。
                      </Notice.Description>
                    </Notice>
                  </Forms.Section.Column>
                  <Forms.Section.Column>
                    <Licenses.Form.Fields
                      schema="create"
                      include={["key"]}
                      fieldVariant="stacking"
                    />
                    <Notice className="max-w-3xl">
                      <Notice.Description>
                        创建卡密时可以手动指定卡密值。
                      </Notice.Description>
                    </Notice>
                  </Forms.Section.Column>
                </Forms.Section.Columns>
              </Forms.Section.Card>

              <DocumentationLink page="licenses" />
            </div>
          </Forms.Section.Step>
        </Forms.Layout.Wizard>
      </Forms.Container.Dialog>
    </Forms.Provider>
  )
}

import { useCallback } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import * as Schemas from "@/schemas"
import { Environment } from "@/types/environments"

import { useUpdateEnvironment } from "@/queries/environments"

import { toast } from "@/lib/toast"

import * as Forms from "@/components/forms"
import * as Environments from "@/components/environments"
import DocumentationLink from "@/components/documentation-link"

interface EditEnvironmentFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  environment: Environment
}

export default function EditEnvironmentForm({
  open,
  onOpenChange,
  environment,
}: EditEnvironmentFormProps) {
  const updateEnvironment = useUpdateEnvironment(environment.id)

  const form = useForm<
    Schemas.Environments.UpdateFormValues,
    unknown,
    Schemas.Environments.UpdateValues
  >({
    resolver: zodResolver(Schemas.Environments.UpdateSchema),
    mode: "onChange",
    values: {
      name: environment.attributes.name,
      code: environment.attributes.code,
    },
  })

  const handleSubmit = useCallback(
    async (values: Schemas.Environments.UpdateValues) => {
      await updateEnvironment.mutateAsync(values)
      toast({ message: "已更新环境", variant: "success" })
    },
    [updateEnvironment],
  )

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Dialog
        open={open}
        onOpenChange={onOpenChange}
        disableOverlay
      >
        <Forms.Layout.Sheet
          title="编辑环境"
          onSubmit={handleSubmit}
          errorMessage="环境更新失败"
          isPending={updateEnvironment.isPending}
          submitLabel="更新"
        >
          <Forms.Section.Columns title="属性">
            <Forms.Section.Column>
              <Environments.Form.Fields
                schema="edit"
                include={["name", "code"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Column>
          </Forms.Section.Columns>

          <DocumentationLink page="environments" className="mx-0" />
        </Forms.Layout.Sheet>
      </Forms.Container.Dialog>
    </Forms.Provider>
  )
}

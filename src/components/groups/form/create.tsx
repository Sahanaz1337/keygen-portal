import { useCallback } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import * as Schemas from "@/schemas"
import { useCreateGroup } from "@/queries/groups"
import { useResourceNavigate } from "@/hooks/use-resource-navigate"

import { toast } from "@/lib/toast"

import * as Forms from "@/components/forms"
import * as Groups from "@/components/groups"
import DocumentationLink from "@/components/documentation-link"

interface CreateGroupFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function CreateGroupForm({
  open,
  onOpenChange,
}: CreateGroupFormProps) {
  const form = useForm<
    Schemas.Groups.CreateFormValues,
    unknown,
    Schemas.Groups.CreateValues
  >({
    resolver: zodResolver(Schemas.Groups.CreateSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      maxUsers: null,
      maxLicenses: null,
      maxMachines: null,
      metadata: [],
    },
  })
  const createGroup = useCreateGroup()
  const navigateToResource = useResourceNavigate()

  const handleSubmit = useCallback(
    async (values: Schemas.Groups.CreateValues) => {
      const group = await createGroup.mutateAsync(values)
      toast({ message: "已创建分组", variant: "success" })
      await navigateToResource(group)
    },
    [createGroup, navigateToResource],
  )

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Dialog open={open} onOpenChange={onOpenChange}>
        <Forms.Layout.Wizard
          description="新建分组"
          onSubmit={handleSubmit}
          isPending={createGroup.isPending}
          errorMessage="分组创建失败"
          className="md:h-[52vh]!"
        >
          <Forms.Section.Step
            crumb="Group attributes"
            fields={[
              "name",
              "maxUsers",
              "maxLicenses",
              "maxMachines",
              "metadata",
            ]}
          >
            <Forms.Field.Title>
              <Groups.Form.Fields
                schema="create"
                include={["name"]}
                titleVariant
                fieldVariant="stacking"
                autoFocus="name"
              />
            </Forms.Field.Title>

            <Forms.Section.Card title="分组属性">
              <Forms.Section.Columns>
                <Forms.Section.Column>
                  <Groups.Form.Fields
                    schema="create"
                    include={["maxUsers", "maxLicenses"]}
                    fieldVariant="stacking"
                  />
                </Forms.Section.Column>
                <Forms.Section.Column>
                  <Groups.Form.Fields
                    schema="create"
                    include={["maxMachines"]}
                    fieldVariant="stacking"
                  />
                </Forms.Section.Column>
              </Forms.Section.Columns>

              <Groups.Form.Fields
                schema="create"
                include={["metadata"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Card>

            <DocumentationLink page="groups" />
          </Forms.Section.Step>
        </Forms.Layout.Wizard>
      </Forms.Container.Dialog>
    </Forms.Provider>
  )
}

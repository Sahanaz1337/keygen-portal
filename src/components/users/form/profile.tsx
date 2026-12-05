import { useCallback } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import * as Schemas from "@/schemas"

import { useGetCurrentUser, useUpdateCurrentUser } from "@/queries/users"

import { toast } from "@/lib/toast"

import * as Users from "@/components/users"
import * as Forms from "@/components/forms"

interface EditProfileFormProps {
  title?: string
  onClose?: () => void
}

export default function EditProfileForm({
  title,
  onClose,
}: EditProfileFormProps) {
  const { data: user } = useGetCurrentUser()
  const updateUser = useUpdateCurrentUser()

  const form = useForm<
    Schemas.Users.UpdateFormValues,
    unknown,
    Schemas.Users.UpdateValues
  >({
    resolver: zodResolver(Schemas.Users.UpdateSchema),
    mode: "onChange",
    values: {
      email: user?.attributes.email ?? "",
      firstName: user?.attributes.firstName ?? null,
      lastName: user?.attributes.lastName ?? null,
    },
  })

  const handleSubmit = useCallback(
    async (values: Schemas.Users.UpdateValues) => {
      await updateUser.mutateAsync(values)
      toast({ message: "个人档案已更新", variant: "success" })
    },
    [updateUser],
  )

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Page>
        <Forms.Layout.Sheet
          title={title}
          onSubmit={handleSubmit}
          errorMessage="更新档案失败"
          isPending={updateUser.isPending}
          submitLabel="更新"
          onClose={onClose}
          inline
        >
          <div className="space-y-4">
            <Users.Form.Fields
              schema="edit"
              include={["email", "firstName", "lastName"]}
              fieldVariant="stacking"
            />
          </div>
        </Forms.Layout.Sheet>
      </Forms.Container.Page>
    </Forms.Provider>
  )
}

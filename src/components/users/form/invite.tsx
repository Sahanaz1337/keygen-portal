import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { Separator } from "@/components/ui/separator"

import { UserRole } from "@/types/users"

import { useCreateUser, useForgotPassword } from "@/queries/users"

import { usePermissions } from "@/hooks/use-permissions"

import { toast } from "@/lib/toast"
import { permissionsForRole } from "@/lib/permissions"

import * as Schemas from "@/schemas"

import * as keygen from "@/keygen"
import * as Users from "@/components/users"
import * as Forms from "@/components/forms"
import { Notice } from "@/components/notice"

interface InviteUserFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function InviteUserForm({
  open,
  onOpenChange,
}: InviteUserFormProps) {
  const createUser = useCreateUser()
  const resetPassword = useForgotPassword()

  const { permissions: currentPermissions } = usePermissions()

  const form = useForm<Schemas.Users.InviteValues>({
    resolver: zodResolver(Schemas.Users.InviteSchema),
    mode: "onChange",
    defaultValues: {
      email: "",
      role: UserRole.Admin,
      permissions: permissionsForRole(currentPermissions, UserRole.Admin),
    },
  })

  const handleSubmit = async (values: Schemas.Users.InviteValues) => {
    await createUser.mutateAsync(values)
    await resetPassword.mutateAsync({ email: values.email })
    toast({ message: "邀请已发送", variant: "success" })
  }

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Dialog open={open} onOpenChange={onOpenChange}>
        <Forms.Layout.Sheet
          title="邀请团队成员"
          onSubmit={handleSubmit}
          errorMessage="发送邀请失败"
          submitLabel="发送邀请"
          isPending={createUser.isPending || resetPassword.isPending}
          className={
            keygen.config.isCE ? "md:h-auto! md:max-h-[65dvh]" : "md:h-[54vh]!"
          }
        >
          <Forms.Section.Columns>
            <Forms.Section.Column>
              <Users.Form.Fields
                include={["email", "internalRole"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Column>
            <Forms.Section.Column>
              <Users.Form.Fields
                include={["firstName", "lastName"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Column>
          </Forms.Section.Columns>

          {!keygen.config.isCE && (
            <>
              <Separator dashed className="my-6" />
              <Users.Form.Fields
                schema="invite"
                include={["internalPermissions"]}
                fieldVariant="stacking"
              />

              <Notice className="mt-4">
                <Notice.Title>新成员默认继承你的权限。</Notice.Title>
                <Notice.Description>
                  请按工作需要分配权限。移除已标记的必需权限后，该成员将无法进入管理后台。
                </Notice.Description>
              </Notice>
            </>
          )}
        </Forms.Layout.Sheet>
      </Forms.Container.Dialog>
    </Forms.Provider>
  )
}

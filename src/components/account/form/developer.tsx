import { useCallback } from "react"
import { useForm } from "react-hook-form"

import * as Schemas from "@/schemas"

import { useGetAccount, useUpdateAccount } from "@/queries/accounts"

import { toast } from "@/lib/toast"

import * as Forms from "@/components/forms"
import * as Account from "@/components/account"

interface DeveloperFormProps {
  title?: string
  onClose?: () => void
}

export default function DeveloperForm({ title, onClose }: DeveloperFormProps) {
  const { data: account } = useGetAccount()
  const updateAccount = useUpdateAccount()

  const form = useForm<Schemas.Account.DeveloperValues>({
    mode: "onChange",
    values: {
      apiVersion: account?.attributes.apiVersion ?? "",
      protected: account?.attributes.protected ?? false,
    },
  })

  const handleSubmit = useCallback(
    async (values: Schemas.Account.DeveloperValues) => {
      await updateAccount.mutateAsync(values)
      toast({ message: "开发者设置已更新", variant: "success" })
    },
    [updateAccount],
  )

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Page>
        <Forms.Layout.Sheet
          title={title}
          onSubmit={handleSubmit}
          errorMessage="更新开发者设置失败"
          isPending={updateAccount.isPending}
          submitLabel="保存"
          onClose={onClose}
          inline
        >
          <div className="space-y-4">
            <Account.Form.Fields
              include={["apiVersion", "protected"]}
              fieldVariant="stacking"
            />
          </div>
        </Forms.Layout.Sheet>
      </Forms.Container.Page>
    </Forms.Provider>
  )
}

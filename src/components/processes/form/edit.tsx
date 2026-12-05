import { useCallback } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useParams } from "@tanstack/react-router"

import * as Schemas from "@/schemas"
import { useGetProcess, useUpdateProcess } from "@/queries/processes"

import { toast } from "@/lib/toast"
import { recordToMetadataPairs } from "@/schemas/metadata"

import * as Forms from "@/components/forms"
import * as Processes from "@/components/processes"

interface EditProcessFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function EditProcessForm({
  open,
  onOpenChange,
}: EditProcessFormProps) {
  const { id } = useParams({ from: "/$accountId/app/processes/$id" })
  const { data: process } = useGetProcess(id)

  const updateProcess = useUpdateProcess(process?.id ?? "")

  const form = useForm<
    Schemas.Processes.UpdateFormValues,
    unknown,
    Schemas.Processes.UpdateValues
  >({
    resolver: zodResolver(Schemas.Processes.UpdateSchema),
    mode: "onChange",
    values: {
      metadata: recordToMetadataPairs(process?.attributes.metadata),
    },
  })

  const handleSubmit = useCallback(
    async (values: Schemas.Processes.UpdateValues) => {
      await updateProcess.mutateAsync(values)
      toast({ message: "已更新进程", variant: "success" })
    },
    [updateProcess],
  )

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Dialog open={open} onOpenChange={onOpenChange}>
        <Forms.Layout.Sheet
          title="编辑进程"
          onSubmit={handleSubmit}
          errorMessage="进程更新失败"
          isPending={updateProcess.isPending}
          submitLabel="更新"
        >
          <Processes.Form.Fields
            schema="edit"
            include={["metadata"]}
            fieldVariant="stacking"
          />
        </Forms.Layout.Sheet>
      </Forms.Container.Dialog>
    </Forms.Provider>
  )
}

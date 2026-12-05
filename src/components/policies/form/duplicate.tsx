import { useCallback, useMemo } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useParams } from "@tanstack/react-router"

import { toast } from "@/lib/toast"

import {
  useGetPolicy,
  useCreatePolicy,
  useListPolicyEntitlements,
  useAttachPolicyEntitlements,
} from "@/queries/policies"
import { useCreateEntitlement } from "@/queries/entitlements"
import { useResourceNavigate } from "@/hooks/use-resource-navigate"

import * as Schemas from "@/schemas"

import { PolicyMode } from "@/types/policies"
import { settleCreateEntitlements } from "@/lib/entitlements"

import * as Forms from "@/components/forms"
import * as Loading from "@/components/loading"
import * as Policies from "@/components/policies"
import { Notice } from "@/components/notice"
import { Separator } from "@/components/ui/separator"
import CollapsibleCard from "@/components/collapsible-card"

interface DuplicatePolicyFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function DuplicatePolicyForm({
  open,
  onOpenChange,
}: DuplicatePolicyFormProps) {
  const { id } = useParams({ from: "/$accountId/app/policies/$id" })
  const {
    data: policy,
    isLoading: policyLoading,
    isError: policyError,
  } = useGetPolicy(id)
  const { data: policyEntitlements = [] } = useListPolicyEntitlements(id, {
    limit: 100,
  })

  const createPolicy = useCreatePolicy()
  const createEntitlement = useCreateEntitlement()
  const attachEntitlements = useAttachPolicyEntitlements()

  const navigateToResource = useResourceNavigate()
  const mode = PolicyMode.Duplicate

  const defaultValues = useMemo(() => {
    if (!policy) return undefined
    const values =
      Schemas.Policies.getFormValuesFromPolicy<Schemas.Policies.CreateFormValues>(
        policy,
        { product: true },
      )
    return {
      ...values,
      name: `${values.name} (dup)`,
      entitlements: { attach: policyEntitlements.map((e) => e.id), create: [] },
    }
  }, [policy, policyEntitlements])

  const form = useForm<
    Schemas.Policies.CreateFormValues,
    unknown,
    Schemas.Policies.CreateValues
  >({
    resolver: zodResolver(Schemas.Policies.CreateSchema),
    mode: "onChange",
    values: defaultValues,
  })

  const handleSubmit = useCallback(
    async (values: Schemas.Policies.CreateValues) => {
      if (!policy) return

      const createdEntitlementIds = await settleCreateEntitlements({
        form,
        createMutation: createEntitlement,
        values: values.entitlements,
      })
      if (!createdEntitlementIds) {
        throw new Error("Failed to create entitlement(s)")
      }

      const created = await createPolicy.mutateAsync({
        ...values,
        entitlements: { attach: [], create: [] },
      })

      if (createdEntitlementIds.length > 0)
        await attachEntitlements.mutateAsync({
          policyId: created.id,
          entitlementIds: createdEntitlementIds,
        })

      toast({ message: "已创建授权策略", variant: "success" })
      await navigateToResource(created)
    },
    [
      form,
      policy,
      createPolicy,
      createEntitlement,
      attachEntitlements,
      navigateToResource,
    ],
  )

  if (policyLoading) {
    return (
      <div className="flex w-full justify-center py-8">
        <Loading.Dots />
      </div>
    )
  }

  if (policyError || !policy) {
    return (
      <p className="text-center text-sm text-destructive">授权策略加载失败</p>
    )
  }

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Dialog
        open={open}
        onOpenChange={onOpenChange}
        size="fullscreen"
      >
        {policyLoading ? (
          <div className="flex w-full justify-center py-8">
            <Loading.Dots />
          </div>
        ) : policyError || !policy ? (
          <p className="text-center text-sm text-destructive">
            授权策略加载失败
          </p>
        ) : (
          <Forms.Layout.Sheet
            title="复制现有授权策略"
            onSubmit={handleSubmit}
            errorMessage="授权策略创建失败"
            isPending={
              createPolicy.isPending ||
              createEntitlement.isPending ||
              attachEntitlements.isPending
            }
            submitLabel="创建"
            size="fullscreen"
          >
            <Forms.Section.Columns title="属性">
              <Forms.Section.Column>
                <Policies.Form.Fields
                  schema="create"
                  mode={mode}
                  include={[
                    "authenticationStrategy",
                    "checkInInterval",
                    "checkInIntervalCount",
                    "componentMatchingStrategy",
                    "componentUniquenessStrategy",
                    "duration",
                    "expirationBasis",
                    "expirationStrategy",
                    "floating",
                    "heartbeatBasis",
                    "heartbeatCullStrategy",
                    "heartbeatDuration",
                    "heartbeatResurrectionStrategy",
                    "machineLeasingStrategy",
                    "machineMatchingStrategy",
                    "machineUniquenessStrategy",
                    "maxCores",
                    "maxMemory",
                    "maxDisk",
                    "maxMachines",
                  ]}
                />
              </Forms.Section.Column>
              <Forms.Section.Column>
                <Policies.Form.Fields
                  schema="create"
                  mode={mode}
                  include={[
                    "maxProcesses",
                    "maxUses",
                    "maxUsers",
                    "name",
                    "overageStrategy",
                    "processLeasingStrategy",
                    "product",
                    "protected",
                    "renewalBasis",
                    "renewalStrategy",
                    "requireCheckIn",
                    "requireChecksumScope",
                    "requireComponentsScope",
                    "requireFingerprintScope",
                    "requireHeartbeat",
                    "requireMachineScope",
                    "requirePolicyScope",
                    "requireProductScope",
                    "requireUserScope",
                    "requireVersionScope",
                    "strict",
                    "transferStrategy",
                    "usePool",
                  ]}
                />
              </Forms.Section.Column>
            </Forms.Section.Columns>

            <Separator className="my-8" />

            <Forms.Section.Columns>
              <Forms.Section.Column>
                <Policies.Form.Fields
                  schema="create"
                  mode={mode}
                  include={["metadata"]}
                />
              </Forms.Section.Column>
              <Forms.Section.Column>
                <Policies.Form.Fields
                  schema="create"
                  mode={mode}
                  include={["entitlements.attach", "entitlements.create"]}
                />
              </Forms.Section.Column>
            </Forms.Section.Columns>

            <Separator className="my-8" />

            <CollapsibleCard
              title="离线配置"
              defaultOpen={false}
              containerClass="w-full"
            >
              <div className="flex flex-col gap-4">
                <Policies.Form.Fields
                  schema="create"
                  mode={mode}
                  include={["scheme"]}
                />
                <Notice variant="warning">
                  <Notice.Title>
                    为此策略设置密码方案后，卡密会使用数字签名。
                  </Notice.Title>
                  <Notice.Description>
                    签名会让卡密中嵌入的数据无法修改。大多数场景可签出卡密文件，卡密文件无需单独设置密码方案。请避免同时使用签名卡密和卡密文件。
                  </Notice.Description>
                </Notice>
              </div>
            </CollapsibleCard>
          </Forms.Layout.Sheet>
        )}
      </Forms.Container.Dialog>
    </Forms.Provider>
  )
}

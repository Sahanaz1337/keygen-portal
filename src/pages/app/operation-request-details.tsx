import { CircleAlert } from "lucide-react"
import { Link } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import config from "@/keygen/config"
import { useGetLicense } from "@/queries/licenses"
import { useGetMachine } from "@/queries/machines"

type RequestDetail = {
  operation: string
  at: string
  source: string
  status?: number
  durationMs?: number | null
  licenseId?: string
  machineId?: string
  deviceFingerprint?: string
  assetId?: string
  requestId?: string
  clientIp?: string | null
  bridgeIp?: string | null
}

function DetailField({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-baseline gap-2">
      <dt className="text-content-muted">{label}</dt>
      <dd className="min-w-0 wrap-anywhere">{children}</dd>
    </div>
  )
}

function IdentityDetails({ detail }: { detail: RequestDetail }) {
  const license = useGetLicense(detail.licenseId ?? "")
  const machine = useGetMachine(detail.machineId ?? "")
  const key = license.data?.attributes.key
  return (
    <>
      {detail.licenseId && (
        <>
          <DetailField label="关联卡密">
            <Link
              className="underline underline-offset-2"
              to="/$accountId/app/licenses/$id"
              params={{ accountId: config.id, id: detail.licenseId }}
            >
              {license.data?.attributes.name || "查看卡密"}
            </Link>
            {key && key.length > 6 && (
              <span className="ml-1 font-mono">••••{key.slice(-6)}</span>
            )}
          </DetailField>
          <DetailField label="卡密记录编号">
            <span className="font-mono">{detail.licenseId}</span>
          </DetailField>
        </>
      )}
      {detail.machineId && (
        <>
          <DetailField label="设备记录">
            <Link
              className="underline underline-offset-2"
              to="/$accountId/app/machines/$id"
              params={{ accountId: config.id, id: detail.machineId }}
            >
              {machine.data?.attributes.name || detail.machineId}
            </Link>
          </DetailField>
          <DetailField label="机器码">
            {machine.data?.attributes.fingerprint ||
              (machine.isPending ? "读取中…" : "暂无可读取的机器码")}
          </DetailField>
        </>
      )}
      {detail.deviceFingerprint && (
        <DetailField label="Bridge 设备指纹">
          <span className="font-mono">{detail.deviceFingerprint}</span>
        </DetailField>
      )}
      {detail.assetId && (
        <DetailField label="资产编号">
          <span className="font-mono">{detail.assetId}</span>
        </DetailField>
      )}
    </>
  )
}

export default function RequestDetails({ detail }: { detail: RequestDetail }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-10 shrink-0 rounded-full"
          aria-label={`查看${detail.operation}详情`}
        >
          <CircleAlert className="size-4" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        collisionPadding={12}
        aria-label="操作详情"
        className="max-h-[var(--radix-popover-content-available-height)] w-[min(23rem,calc(100vw-1.5rem))] overflow-auto rounded-xl"
      >
        <h3 className="mb-3 text-sm font-semibold">操作详情</h3>
        <dl className="space-y-2 text-sm">
          <DetailField label="操作">{detail.operation}</DetailField>
          <DetailField label="来源">{detail.source}</DetailField>
          {detail.requestId && (
            <DetailField label="Request ID">
              <code>{detail.requestId}</code>
            </DetailField>
          )}
          {detail.clientIp && (
            <DetailField label="客户端 IP">
              <code>{detail.clientIp}</code>
            </DetailField>
          )}
          {detail.bridgeIp && (
            <DetailField label="Bridge 来源 IP">
              <code>{detail.bridgeIp}</code>
            </DetailField>
          )}
          <DetailField label="时间">
            <time dateTime={detail.at}>
              {new Date(detail.at).toLocaleString("zh-CN")}
            </time>
          </DetailField>
          {detail.status != null && (
            <DetailField label="HTTP 状态">{detail.status}</DetailField>
          )}
          {detail.durationMs != null && (
            <DetailField label="耗时">{detail.durationMs} 毫秒</DetailField>
          )}
          <IdentityDetails detail={detail} />
        </dl>
        {!detail.licenseId && (
          <p className="mt-3 border-t border-accent pt-3 text-xs text-content-muted">
            入口日志未记录卡密或机器码，可在业务记录中查看已登记的身份。
          </p>
        )}
      </PopoverContent>
    </Popover>
  )
}

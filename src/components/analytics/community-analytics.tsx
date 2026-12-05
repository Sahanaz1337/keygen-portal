import { Link } from "@tanstack/react-router"
import config from "@/keygen/config"
import { useListWebhookEvents } from "@/queries/webhook-events"
import { WebhookEventStatusLabels } from "@/types/webhook-events"
import { formatRelativeTime } from "@/lib/timestamps"
import { useListLicenses } from "@/queries/licenses"
import { useListMachines } from "@/queries/machines"
import { usePermissions } from "@/hooks/use-permissions"
import { LicenseStatusLabels, type LicenseStatus } from "@/types/licenses"

import * as Loading from "@/components/loading"
import AnalyticsCard from "./card"

const PAGE_SIZE = 100
const DAY_MS = 86_400_000

function Status({
  loading,
  error,
  children,
}: {
  loading: boolean
  error: boolean
  children: React.ReactNode
}) {
  if (loading) return <Loading.Dots />
  if (error) return <p role="alert">读取统计失败。请检查连接后重试。</p>
  return children
}

export default function CommunityAnalytics() {
  const { can } = usePermissions()
  const canSeeLicenses = can("license.read")
  const canSeeMachines = can("machine.read")
  const canSeeDeliveries = can("webhook-event.read")
  const params = { cursor: "", pageSize: PAGE_SIZE }
  const licenses = useListLicenses(params, { enabled: canSeeLicenses })
  const machines = useListMachines(params, { enabled: canSeeMachines })
  const deliveries = useListWebhookEvents(
    { cursor: "", pageSize: 8 },
    { enabled: canSeeDeliveries },
  )

  const now = Date.now()
  const end = now + 30 * DAY_MS
  const expiryCount = licenses.data.filter(({ attributes }) => {
    const expiry = attributes.expiry ? Date.parse(attributes.expiry) : NaN
    return expiry >= now && expiry <= end
  }).length

  const statusCounts = new Map<LicenseStatus, number>()
  for (const { attributes } of licenses.data) {
    statusCounts.set(
      attributes.status,
      (statusCounts.get(attributes.status) ?? 0) + 1,
    )
  }

  return (
    <section aria-labelledby="community-analytics" className="space-y-4">
      <div className="space-y-1">
        <h2 id="community-analytics" className="text-base font-bold">
          授权与设备概览
        </h2>
        <p className="text-sm text-content-subdued">
          每类最多统计当前权限下可查的前 {PAGE_SIZE} 条记录。
        </p>
      </div>
      {!canSeeLicenses && !canSeeMachines && !canSeeDeliveries && (
        <p className="text-sm text-content-muted">
          当前账号没有读取此概览的权限。
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {canSeeLicenses && (
          <>
            <AnalyticsCard title="样本卡密数">
              <Status loading={licenses.isLoading} error={licenses.isError}>
                <p className="text-2xl font-bold tabular-nums">
                  {licenses.data.length}
                </p>
              </Status>
            </AnalyticsCard>
            <AnalyticsCard title="样本中 30 天内到期">
              <Status loading={licenses.isLoading} error={licenses.isError}>
                <p className="text-2xl font-bold tabular-nums">{expiryCount}</p>
              </Status>
            </AnalyticsCard>
          </>
        )}
        {canSeeMachines && (
          <AnalyticsCard title="样本设备数">
            <Status loading={machines.isLoading} error={machines.isError}>
              <p className="text-2xl font-bold tabular-nums">
                {machines.data.length}
              </p>
            </Status>
          </AnalyticsCard>
        )}
      </div>
      {canSeeLicenses && (
        <AnalyticsCard title="样本卡密状态">
          <Status loading={licenses.isLoading} error={licenses.isError}>
            {statusCounts.size === 0 ? (
              <p className="text-sm text-content-muted">暂无卡密记录</p>
            ) : (
              <ul className="space-y-3">
                {Array.from(statusCounts, ([status, count]) => (
                  <li
                    key={status}
                    className="grid grid-cols-[6rem_1fr_auto] items-center gap-3"
                  >
                    <span>{LicenseStatusLabels[status] ?? "状态未知"}</span>
                    <div
                      aria-hidden="true"
                      className="h-2 rounded-full bg-accent"
                    >
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{
                          width: `${(count / licenses.data.length) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="tabular-nums">{count}</span>
                  </li>
                ))}
              </ul>
            )}
          </Status>
        </AnalyticsCard>
      )}
      {canSeeDeliveries && (
        <AnalyticsCard
          title="最近 Webhook 投递"
          action={
            <Link
              to="/$accountId/app/webhook-events"
              params={{ accountId: config.id }}
              className="text-sm text-content-subdued hover:underline"
            >
              查看全部
            </Link>
          }
        >
          <Status loading={deliveries.isLoading} error={deliveries.isError}>
            {deliveries.data.length === 0 ? (
              <p className="text-sm text-content-muted">
                暂无 Webhook 投递记录
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {deliveries.data.map(({ id, attributes }) => (
                  <li
                    key={id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                  >
                    <Link
                      to="/$accountId/app/webhook-events/$id"
                      params={{ accountId: config.id, id }}
                      className="min-w-0 break-all hover:underline"
                    >
                      {attributes.event}
                    </Link>
                    <span className="flex gap-3 text-content-subdued">
                      <span>
                        {WebhookEventStatusLabels[attributes.status] ??
                          "未知状态"}
                      </span>
                      <span>{formatRelativeTime(attributes.created)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Status>
        </AnalyticsCard>
      )}
    </section>
  )
}

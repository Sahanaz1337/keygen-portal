import { useQuery } from "@tanstack/react-query"
import { Activity, Clock3, KeyRound, ShieldAlert } from "lucide-react"
import { Link } from "@tanstack/react-router"
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import client from "@/keygen/client"
import config from "@/keygen/config"
import { useGetCurrentUser } from "@/queries/users"
import { auditDate, statsSchema } from "@/lib/request-audit"
import { z } from "zod"
import { UserRole } from "@/types/users"

type Stats = z.infer<typeof statsSchema>
const panel =
  "min-w-0 rounded-xl border border-accent bg-background-1 p-4 sm:p-5"

function Trends({
  name,
  data,
  daily = false,
}: {
  name: string
  data: Stats["today"]
  daily?: boolean
}) {
  return (
    <section className={panel} aria-label={name}>
      <h3 className="mb-4 font-semibold">{name}</h3>
      <div className="h-52 sm:h-64">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <ComposedChart
            data={data}
            margin={{ top: 8, right: 6, left: -14, bottom: 4 }}
          >
            <CartesianGrid vertical={false} stroke="var(--color-accent)" />
            <XAxis dataKey="label" minTickGap={22} tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
            <Tooltip
              contentStyle={{
                background: "var(--color-background-2)",
                border: "1px solid var(--color-accent)",
                borderRadius: 12,
              }}
              labelStyle={{ color: "var(--color-content)" }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {daily ? (
              <>
                <Area
                  name="API 请求"
                  dataKey="requests"
                  stroke="#758afa"
                  fill="#758afa"
                  fillOpacity={0.16}
                  isAnimationActive={false}
                />
                <Area
                  name="HTTP 失败"
                  dataKey="errors"
                  stroke="#ed7584"
                  fill="#ed7584"
                  fillOpacity={0.13}
                  isAnimationActive={false}
                />
              </>
            ) : (
              <>
                <Bar
                  name="激活请求"
                  dataKey="activations"
                  fill="#7989f1"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
                <Bar
                  name="激活成功"
                  dataKey="successfulActivations"
                  fill="#49b995"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
              </>
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}

function Ranked({
  title,
  rows,
  code = false,
}: {
  title: string
  rows: { label: string; total: number }[]
  code?: boolean
}) {
  const scale = Math.max(1, ...rows.map((row) => row.total))
  return (
    <section className={panel}>
      <h3 className="mb-4 font-semibold">{title}</h3>
      {rows.length ? (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.label} className="space-y-1">
              <div className="flex justify-between gap-3 text-sm">
                <span className={code ? "font-mono wrap-anywhere" : ""}>
                  {row.label}
                </span>
                <span className="tabular-nums">
                  {row.total.toLocaleString("zh-CN")}
                </span>
              </div>
              <div
                className="h-1.5 overflow-hidden rounded-full bg-background-3"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full bg-[#7989f1]"
                  style={{ width: (100 * row.total) / scale + "%" }}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-4 text-sm text-content-muted">今日本项暂无记录。</p>
      )}
    </section>
  )
}

export default function RequestDashboard() {
  const { data: me } = useGetCurrentUser()
  const query = useQuery({
    queryKey: ["request-audit-stats", config.id, me?.id],
    enabled: !config.isDemo && me?.attributes.role === UserRole.Admin,
    queryFn: async ({ signal }) =>
      statsSchema.parse(await client.portalAudit("stats", signal)),
    gcTime: 0,
    retry: false,
    refetchInterval: 30_000,
  })
  if (config.isDemo || me?.attributes.role !== UserRole.Admin) return null
  if (query.isPending)
    return (
      <Skeleton aria-label="正在读取 API 统计" className="h-48 rounded-xl" />
    )
  const data = query.data
  if (!data)
    return (
      <section className={panel}>
        <h2 className="font-semibold">API 请求活动</h2>
        <p className="mt-2 text-sm text-content-muted">
          暂时无法读取请求统计。
        </p>
      </section>
    )
  const totals = data.today.reduce(
    (sum, hour) => ({
      requests: sum.requests + hour.requests,
      activations: sum.activations + hour.activations,
      successfulActivations:
        sum.successfulActivations + hour.successfulActivations,
      errors: sum.errors + hour.errors,
    }),
    { requests: 0, activations: 0, successfulActivations: 0, errors: 0 },
  )
  const cards = [
    { label: "今日 API 请求", count: totals.requests, icon: Activity },
    { label: "今日激活请求", count: totals.activations, icon: Clock3 },
    {
      label: "今日激活成功",
      count: totals.successfulActivations,
      icon: KeyRound,
    },
    { label: "今日 HTTP 失败", count: totals.errors, icon: ShieldAlert },
  ]
  return (
    <section className="space-y-4" aria-label="API 请求活动">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">API 请求活动</h2>
          <p className="text-xs text-content-muted">
            北京时间 · 采集始于 {auditDate(data.coverageSince)} · 最近更新{" "}
            {auditDate(data.updated)}
          </p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link
            to="/$accountId/app/operations"
            params={{ accountId: config.id }}
          >
            查看请求日志
          </Link>
        </Button>
      </header>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {cards.map(({ label, count, icon: Icon }) => (
          <article className={panel} key={label}>
            <div className="flex items-center justify-between gap-2 text-sm font-medium text-content-muted">
              <span>{label}</span>
              <Icon className="size-4 shrink-0" />
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums sm:text-3xl">
              {count.toLocaleString("zh-CN")}
            </p>
          </article>
        ))}
      </div>
      <div className="grid gap-3 xl:grid-cols-2">
        <Trends name="今日激活 · 按小时" data={data.today} />
        <Trends
          name="每日 API 请求与失败 · 最近 30 天"
          data={data.days}
          daily
        />
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <Ranked
          title="今日 HTTP 状态"
          rows={data.statuses.map((row) => ({
            label: String(row.status),
            total: row.total,
          }))}
        />
        <Ranked
          title="今日入口请求"
          rows={data.sources.map((row) => ({
            label: row.source,
            total: row.total,
          }))}
        />
        <Ranked
          title="今日异常客户端 IP"
          rows={data.ips.map((row) => ({ label: row.ip, total: row.total }))}
          code
        />
      </div>
    </section>
  )
}

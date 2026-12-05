import { useState } from "react"
import { Link } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import { Activity, RefreshCw } from "lucide-react"
import { z } from "zod"

import PageHeader from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import client from "@/keygen/client"
import config from "@/keygen/config"
import { useGetCurrentUser } from "@/queries/users"

const operations = {
  challenge: "设备认证请求",
  lease: "授权会话",
  asset: "资产授权",
  activation: "设备激活",
  deactivation: "解除激活",
  validate: "许可证校验",
  release: "版本分发",
  webhook: "Webhook 管理",
} as const

const snapshot = z.object({
  sampledAt: z.string().datetime(),
  sources: z.array(
    z.object({
      label: z.string(),
      available: z.boolean(),
      limited: z.boolean(),
    }),
  ),
  services: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      group: z.string(),
      state: z.enum(["online", "ready", "offline", "unknown"]),
    }),
  ),
  counts: z.array(
    z.object({
      operation: z.enum([
        "challenge",
        "lease",
        "asset",
        "activation",
        "deactivation",
        "validate",
        "release",
        "webhook",
      ]),
      total: z.number().int().nonnegative(),
      errors: z.number().int().nonnegative(),
    }),
  ),
  requests: z.array(
    z.object({
      at: z.string().datetime(),
      source: z.string(),
      operation: z.enum([
        "challenge",
        "lease",
        "asset",
        "activation",
        "deactivation",
        "validate",
        "release",
        "webhook",
      ]),
      status: z.number().int(),
      durationMs: z.number().nonnegative().nullable(),
    }),
  ),
  release: z
    .object({ tag: z.string(), observedAt: z.string().datetime() })
    .nullable(),
})

type Request = z.infer<typeof snapshot>["requests"][number]

const serviceStates = {
  online: "运行中",
  ready: "已就绪",
  offline: "未运行",
  unknown: "未知",
} as const

const formatTime = (value: string) => new Date(value).toLocaleString("zh-CN")
const surface = "rounded-xl border border-accent bg-background-1 p-4"

function RequestList({ items, empty }: { items: Request[]; empty: string }) {
  return items.length ? (
    <ul className="divide-y divide-accent">
      {items.map((item, index) => (
        <li
          key={index}
          className="grid grid-cols-2 gap-x-3 gap-y-1 py-2.5 text-sm sm:grid-cols-[1.2fr_1.4fr_1.4fr_.55fr_.6fr]"
        >
          <span className="font-medium">{operations[item.operation]}</span>
          <span className="text-content-muted">{item.source}</span>
          <time className="text-content-muted tabular-nums" dateTime={item.at}>
            {formatTime(item.at)}
          </time>
          <span
            className={
              item.status >= 400
                ? "text-destructive tabular-nums"
                : "tabular-nums"
            }
            aria-label={`HTTP ${item.status}`}
          >
            {item.status}
          </span>
          {item.durationMs != null && (
            <span className="text-content-muted tabular-nums">
              {item.durationMs} ms
            </span>
          )}
        </li>
      ))}
    </ul>
  ) : (
    <p className="py-4 text-sm text-content-muted">{empty}</p>
  )
}

export default function OperationsPage() {
  const [source, setSource] = useState("")
  const [failures, setFailures] = useState(false)
  const { data: me } = useGetCurrentUser()
  const query = useQuery({
    queryKey: ["portal-operations", config.id, me?.id],
    queryFn: async ({ signal }) =>
      snapshot.parse(await client.readPortalOperations(signal)),
    enabled: !config.isDemo && !!me,
    gcTime: 0,
    retry: false,
    refetchInterval: 60_000,
  })
  const data = query.isError ? undefined : query.data

  return (
    <section className="flex h-dvh flex-col">
      <PageHeader title="运行诊断">
        <Button
          size="sm"
          variant="outline"
          disabled={config.isDemo || query.isFetching}
          onClick={() => void query.refetch()}
        >
          <RefreshCw
            className={
              query.isFetching ? "motion-safe:animate-spin" : undefined
            }
          />
          刷新
        </Button>
      </PageHeader>

      <div className="min-h-0 flex-1 overflow-auto px-4 pt-4 pb-8 md:px-8">
        {query.isLoading && (
          <Skeleton
            role="status"
            aria-label="正在加载运行诊断"
            className="h-40 w-full rounded-xl"
          />
        )}
        {!data && !query.isLoading && (
          <div className={surface} role="status">
            <Activity className="mb-2 size-5" />
            <h2 className="font-semibold">
              {query.error?.message === "signed-out"
                ? "登录已失效，请重新登录"
                : query.error?.message === "forbidden"
                  ? "需要账户管理员权限"
                  : "运行诊断暂不可用"}
            </h2>
            <p className="mt-1 text-sm text-content-muted">
              {config.isDemo
                ? "连接实际服务后可查看运行数据。"
                : "请刷新重试。"}
            </p>
          </div>
        )}
        {data && (
          <Tabs defaultValue="overview" className="mx-auto w-full max-w-6xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <TabsList aria-label="诊断视图">
                <TabsTrigger value="overview">服务概览</TabsTrigger>
                <TabsTrigger value="requests">请求日志</TabsTrigger>
                <TabsTrigger value="activations">激活记录</TabsTrigger>
              </TabsList>
              <time
                className="text-xs text-content-muted"
                dateTime={data.sampledAt}
              >
                采集于 {formatTime(data.sampledAt)}
              </time>
            </div>
            <TabsContent value="overview" className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  ...new Set(data.services.map((service) => service.group)),
                ].map((group) => (
                  <section key={group} className={surface}>
                    <h2 className="mb-2 font-semibold">{group}</h2>
                    <ul className="space-y-2">
                      {data.services
                        .filter((service) => service.group === group)
                        .map((service) => (
                          <li
                            key={service.id}
                            className="flex items-center justify-between gap-3 text-sm"
                          >
                            <span>{service.label}</span>
                            <span
                              className={
                                service.state === "offline"
                                  ? "text-destructive"
                                  : "text-content-muted"
                              }
                            >
                              {serviceStates[service.state]}
                            </span>
                          </li>
                        ))}
                    </ul>
                  </section>
                ))}
              </div>
              <section className={surface}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold">发行监测</h2>
                  <Button variant="outline" size="sm" asChild>
                    <Link
                      to="/$accountId/app/releases"
                      params={{ accountId: config.id }}
                    >
                      版本管理
                    </Link>
                  </Button>
                </div>
                {data.release ? (
                  <p className="mt-1 text-sm text-content-muted">
                    最近观察到的版本 {data.release.tag} ·{" "}
                    {formatTime(data.release.observedAt)}
                  </p>
                ) : (
                  <p className="mt-1 text-sm text-content-muted">
                    暂无发行监测回执。
                  </p>
                )}
              </section>
            </TabsContent>

            <TabsContent value="requests" className="space-y-4">
              <section className={surface}>
                <h2 className="font-semibold">最近 24 小时请求采样</h2>
                <p className="mt-1 text-sm text-content-muted">
                  这里只统计 HTTP
                  状态。授权请求返回成功时，业务结果以服务签发为准。
                </p>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {data.counts.map(({ operation, total, errors }) => (
                    <li
                      key={operation}
                      className="rounded-lg bg-background-2 p-3 text-sm"
                    >
                      <div>{operations[operation]}</div>
                      <div className="mt-1 font-semibold tabular-nums">
                        {total} 次{" "}
                        <span className="text-xs font-normal text-content-muted">
                          ／{errors} 次 HTTP 失败
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 flex flex-wrap gap-x-3 text-xs text-content-muted">
                  {data.sources.map((item) => (
                    <span key={item.label}>
                      {item.label} ·{" "}
                      {item.available
                        ? item.limited
                          ? "近期采样"
                          : "可用"
                        : "暂不可用"}
                    </span>
                  ))}
                </p>
              </section>
              <section className={surface}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold">最近请求</h2>
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <label className="flex items-center gap-2">
                      来源
                      <select
                        className="rounded-md border border-accent bg-background px-2 py-1"
                        value={source}
                        onChange={(event) => setSource(event.target.value)}
                      >
                        <option value="">全部来源</option>
                        {[
                          ...new Set(data.requests.map((item) => item.source)),
                        ].map((label) => (
                          <option key={label}>{label}</option>
                        ))}
                      </select>
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={failures}
                        onChange={(event) => setFailures(event.target.checked)}
                      />
                      仅显示失败
                    </label>
                  </div>
                </div>
                <RequestList
                  items={data.requests
                    .filter(
                      (item) =>
                        (!source || item.source === source) &&
                        (!failures || item.status >= 400),
                    )
                    .slice(0, 60)}
                  empty="没有匹配的请求记录。"
                />
              </section>
            </TabsContent>

            <TabsContent value="activations" className="space-y-4">
              <section className={surface}>
                <h2 className="font-semibold">设备激活与解除</h2>
                <p className="mt-1 text-sm text-content-muted">
                  Keygen 设备注册和解除请求。
                </p>
                <RequestList
                  items={data.requests
                    .filter(
                      (item) =>
                        item.operation === "activation" ||
                        item.operation === "deactivation",
                    )
                    .slice(0, 60)}
                  empty="采样范围内没有设备激活记录。"
                />
              </section>
              <section className={surface}>
                <h2 className="font-semibold">Bridge 设备认证请求</h2>
                <RequestList
                  items={data.requests
                    .filter((item) => item.operation === "challenge")
                    .slice(0, 60)}
                  empty="采样范围内没有设备认证请求。"
                />
              </section>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </section>
  )
}

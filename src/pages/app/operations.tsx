import { useState } from "react"
import { Link } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import { Activity, RefreshCw } from "lucide-react"
import { z } from "zod"

import PageHeader from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import config from "@/keygen/config"
import {
  portalOperationsKey,
  readPortalOperations,
} from "@/queries/portal-operations"
import { useGetCurrentUser } from "@/queries/users"
import RequestDetails from "./operation-request-details"
import RequestAudit, { AuditSelect } from "./request-audit"
import {
  BridgeOverview,
  PostgresOverview,
  bridgeEndpoint,
  bridgeProduct,
  databaseHealth,
} from "./operations-services"
import { useMonitoringSettings } from "@/hooks/use-monitoring-settings"
import { MonitoringSettings } from "./monitoring-settings"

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

const authorizationEvent = z.object({
  at: z.string().datetime(),
  operation: z.enum(["challenge", "lease", "asset", "activation"]),
  licenseId: z.string().uuid(),
  machineId: z.string().uuid().optional(),
  deviceFingerprint: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
  assetId: z.string().uuid().optional(),
})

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
  authorizationEvents: z.array(authorizationEvent).nullable().optional(),
  bridgeProducts: z.array(bridgeProduct).optional(),
  bridgeIngress: z.array(bridgeEndpoint).optional(),
  postgres: z.array(databaseHealth).optional(),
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

type RequestRow = React.ComponentProps<typeof RequestDetails>["detail"]

const recordedOperations: Record<
  z.infer<typeof authorizationEvent>["operation"],
  string
> = {
  challenge: "已发出设备认证挑战",
  lease: "已签发授权会话",
  asset: "已签发资产授权",
  activation: "已注册设备",
}

function RequestList({ items, empty }: { items: RequestRow[]; empty: string }) {
  return items.length ? (
    <ul className="divide-y divide-accent">
      {items.map((item, index) => (
        <li
          key={`${item.at}-${item.source}-${item.operation}-${index}`}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-1.5 text-sm"
        >
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-0.5 lg:grid-cols-[1.4fr_1fr_1.4fr_.55fr_.65fr]">
            <span className="font-medium">{item.operation}</span>
            <span className="text-content-muted">{item.source}</span>
            <time
              className="text-xs text-content-muted tabular-nums lg:text-sm"
              dateTime={item.at}
            >
              {formatTime(item.at)}
            </time>
            {item.status != null && (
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
            )}
            {item.durationMs != null && (
              <span className="text-xs text-content-muted tabular-nums lg:text-sm">
                {item.durationMs} 毫秒
              </span>
            )}
          </div>
          <RequestDetails detail={item} />
        </li>
      ))}
    </ul>
  ) : (
    <p className="py-4 text-sm text-content-muted">{empty}</p>
  )
}

function accessRows(items: Request[]): RequestRow[] {
  return items.map((item) => ({
    ...item,
    operation: operations[item.operation],
  }))
}

const pageTitles = {
  diagnostics: "运行诊断",
  bridge: "Bridge 入口与监控",
  "bridge-products": "Bridge 产品接入",
  postgres: "PostgreSQL 数据库状态",
  "postgres-settings": "PostgreSQL 监控设置",
} as const

export default function OperationsPage({
  view = "diagnostics",
}: {
  view?: keyof typeof pageTitles
}) {
  const [source, setSource] = useState("")
  const [failures, setFailures] = useState(false)
  const { data: me } = useGetCurrentUser()
  const isBridge = view === "bridge" || view === "bridge-products"
  const controls = useMonitoringSettings(
    isBridge ? "bridge" : "postgres",
    `${config.id}:${me?.id ?? ""}`,
  )
  const { settings } = controls
  const query = useQuery({
    queryKey: portalOperationsKey(me?.id),
    queryFn: readPortalOperations,
    select: (data) => snapshot.parse(data),
    enabled: !config.isDemo && !!me,
    gcTime: 0,
    retry: false,
    refetchInterval:
      view === "diagnostics" ? 60_000 : settings.refresh * 60_000 || false,
  })
  const data = query.isError ? undefined : query.data
  const ingress = data?.bridgeIngress
  const first = ingress?.find((item) => item.host === settings.firstIngress)
  const orderedIngress = first
    ? [first, ...(ingress ?? []).filter((item) => item !== first)]
    : ingress
  const databases = data?.postgres
  const selectedDatabase = databases?.find(
    (item) => item.name === settings.database,
  )

  return (
    <section className="flex h-full min-h-0 flex-col">
      <PageHeader title={pageTitles[view]}>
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
        {data && view !== "diagnostics" && (
          <div className="mx-auto w-full max-w-6xl space-y-4">
            <time
              className="block text-xs text-content-muted"
              dateTime={data.sampledAt}
            >
              采集于 {formatTime(data.sampledAt)}
            </time>
            {view === "bridge" && (
              <>
                <BridgeOverview section="ingress" ingress={orderedIngress} />
                <MonitoringSettings
                  controls={controls}
                  ingress={ingress ?? []}
                />
              </>
            )}
            {view === "bridge-products" && (
              <BridgeOverview
                section="products"
                products={data.bridgeProducts}
              />
            )}
            {view === "postgres" && (
              <PostgresOverview
                databases={selectedDatabase ? [selectedDatabase] : databases}
                connectionAlert={settings.connectionAlert}
              />
            )}
            {view === "postgres-settings" && (
              <MonitoringSettings
                controls={controls}
                databases={databases ?? []}
              />
            )}
          </div>
        )}
        {data && view === "diagnostics" && (
          <Tabs
            defaultValue="overview"
            className="mx-auto w-full max-w-[100rem]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <TabsList
                aria-label="诊断视图"
                className="grid h-auto w-full auto-rows-[2.5rem] grid-cols-3 sm:flex sm:h-11 sm:w-fit"
              >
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
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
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
              {me && !config.isDemo && <RequestAudit userId={me.id} />}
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
                    <AuditSelect
                      label="采样来源"
                      value={source || "all"}
                      onChange={(value) =>
                        setSource(value === "all" ? "" : value)
                      }
                      choices={[
                        ["all", "全部来源"],
                        ...[
                          ...new Set(data.requests.map((item) => item.source)),
                        ].map((value) => [value, value] as const),
                      ]}
                    />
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
                  items={accessRows(
                    data.requests
                      .filter(
                        (item) =>
                          (!source || item.source === source) &&
                          (!failures || item.status >= 400),
                      )
                      .slice(0, 60),
                  )}
                  empty="没有匹配的请求记录。"
                />
              </section>
            </TabsContent>

            <TabsContent value="activations" className="space-y-4">
              {data.authorizationEvents !== undefined && (
                <section className={surface}>
                  <h2 className="font-semibold">授权与设备业务记录</h2>
                  <p className="mt-1 text-sm text-content-muted">
                    来自授权签发和设备登记记录。点击行末感叹号查看详情。
                  </p>
                  <RequestList
                    items={(data.authorizationEvents ?? []).map((event) => ({
                      ...event,
                      source:
                        event.operation === "activation" ? "Keygen" : "Bridge",
                      operation: recordedOperations[event.operation],
                    }))}
                    empty={
                      data.authorizationEvents
                        ? "最近 24 小时没有业务记录。"
                        : "暂时无法获取业务记录。"
                    }
                  />
                </section>
              )}

              <section className={surface}>
                <h2 className="font-semibold">设备激活与解除</h2>
                <p className="mt-1 text-sm text-content-muted">
                  Keygen 设备注册和解除请求。
                </p>
                <RequestList
                  items={accessRows(
                    data.requests
                      .filter(
                        (item) =>
                          item.operation === "activation" ||
                          item.operation === "deactivation",
                      )
                      .slice(0, 60),
                  )}
                  empty="采样范围内没有设备激活记录。"
                />
              </section>
              <section className={surface}>
                <h2 className="font-semibold">Bridge 设备认证请求</h2>
                <RequestList
                  items={accessRows(
                    data.requests
                      .filter((item) => item.operation === "challenge")
                      .slice(0, 60),
                  )}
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

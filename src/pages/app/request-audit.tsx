import { useState, type FormEvent } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Download, RefreshCw, Search } from "lucide-react"
import { z } from "zod"
import client from "@/keygen/client"
import config from "@/keygen/config"
import { auditDate } from "@/lib/request-audit"
import * as keygen from "@/keygen"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import RequestDetails from "./operation-request-details"

const rowSchema = z.object({
  at: z.string(),
  requestId: z.string(),
  path: z.string(),
  method: z.string(),
  status: z.number(),
  source: z.string(),
  durationMs: z.number(),
  clientIp: z.string().nullable(),
  bridgeIp: z.string().nullable(),
  licenseId: z.string().nullable(),
  machineId: z.string().nullable(),
})
type Row = z.infer<typeof rowSchema>
type Cursor = [number, string] | null
type Filter = Record<string, string | number | boolean | undefined>
const resultSchema = z.object({
  rows: z.array(rowSchema),
  business: z.array(
    z.object({
      id: z.string(),
      at: z.string(),
      operation: z.enum(["activation", "challenge", "lease", "asset"]),
      licenseId: z.string(),
      machineId: z.string().nullable(),
      deviceFingerprint: z.string().nullable(),
      assetId: z.string().nullable(),
    }),
  ),
  next: z.tuple([z.number(), z.string()]).nullable(),
  coverageSince: z.string(),
  updated: z.string(),
})
const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i

export function AuditSelect({
  label,
  value,
  onChange,
  choices,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  choices: readonly (readonly [string, string])[]
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="min-w-0">
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper">
        {choices.map(([id, name]) => (
          <SelectItem value={id} key={id}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

async function findLicense(value: string) {
  let cursor: string | null | undefined
  do {
    const result = await keygen.licenses.list({
      pageSize: 100,
      pageCursor: cursor,
      environment: null,
    })
    if (result.errors) throw new Error("license-lookup")
    const license = result.data?.find((entry) => entry.attributes.key === value)
    if (license) return license.id
    const next = result.links?.next
    const following =
      next &&
      new URL(next, window.location.origin).searchParams.get("page[cursor]")
    if (!following || following === cursor) break
    cursor = following
  } while (cursor)
  throw new Error("license-not-found")
}

async function findMachine(value: string) {
  const result = await keygen.machines.list({
    filters: { fingerprint: value },
    pageSize: 100,
  })
  if (result.errors) throw new Error("device-lookup")
  const matches = result.data?.filter(
    (entry) => entry.attributes.fingerprint === value,
  )
  if (matches?.length === 1) return matches[0].id
  throw new Error(matches?.length ? "device-ambiguous" : "device-not-found")
}

const errors: Record<string, string> = {
  "license-not-found": "未找到这张卡密。",
  "device-not-found": "未找到这个设备。",
  "device-ambiguous": "有多个设备使用此机器码，请改用设备记录编号。",
  "license-lookup": "暂时无法查找卡密。",
  "device-lookup": "暂时无法查找设备。",
  "invalid-filter": "筛选值格式不正确。",
  "signed-out": "登录已失效，请重新登录。",
  forbidden: "需要账户管理员权限。",
}

function ErrorText({ error }: { error: unknown }) {
  const key = error instanceof Error ? error.message : ""
  return (
    <p role="alert" className="text-sm text-destructive">
      {errors[key] ?? "暂时无法读取请求日志。"}
    </p>
  )
}

function Ip({ ip }: { ip: string | null }) {
  return ip ? (
    <code className="font-mono text-xs wrap-anywhere">{ip}</code>
  ) : (
    <span className="text-content-muted">—</span>
  )
}

function Status({ code }: { code: number }) {
  return (
    <span
      className={
        code >= 400 ? "font-semibold text-destructive" : "font-semibold"
      }
    >
      {code}
    </span>
  )
}

function Details({ row }: { row: Row }) {
  return (
    <RequestDetails
      detail={{
        ...row,
        operation: row.path,
        licenseId: row.licenseId ?? undefined,
        machineId: row.machineId ?? undefined,
      }}
    />
  )
}

const columns = [
  "时间",
  "请求路径",
  "方法",
  "状态",
  "客户端 IP",
  "Bridge 来源 IP",
  "入口",
  "详情",
]

function AuditRows({ rows }: { rows: Row[] }) {
  if (!rows.length)
    return (
      <p className="py-8 text-center text-sm text-content-muted">
        暂无符合条件的请求。
      </p>
    )
  return (
    <>
      <table className="hidden w-full table-fixed border-collapse text-left text-sm xl:table">
        <thead>
          <tr className="border-b border-accent text-xs text-content-muted">
            {columns.map((label, i) => (
              <th
                scope="col"
                key={label}
                className={
                  [
                    "w-[13%]",
                    "w-[24%]",
                    "w-[7%]",
                    "w-[6%]",
                    "w-[15%]",
                    "w-[16%]",
                    "w-[12%]",
                    "w-[7%]",
                  ][i] + " px-2 py-3"
                }
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-accent">
          {rows.map((row) => (
            <tr key={row.requestId}>
              <td className="px-2 tabular-nums">
                <time dateTime={row.at}>{auditDate(row.at)}</time>
              </td>
              <td className="px-2 py-2">
                <code className="text-xs wrap-anywhere">{row.path}</code>
              </td>
              <td className="px-2">{row.method}</td>
              <td className="px-2">
                <Status code={row.status} />
              </td>
              <td className="px-2">
                <Ip ip={row.clientIp} />
              </td>
              <td className="px-2">
                <Ip ip={row.bridgeIp} />
              </td>
              <td className="px-2">{row.source}</td>
              <td className="px-2">
                <Details row={row} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="divide-y divide-accent xl:hidden">
        {rows.map((row) => (
          <li key={row.requestId} className="space-y-2 py-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <time dateTime={row.at} className="tabular-nums">
                {auditDate(row.at)}
              </time>
              <span>
                {row.source} · <Status code={row.status} />
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0">
                <span className="mr-2 text-xs text-content-muted">
                  {row.method}
                </span>
                <code className="text-xs wrap-anywhere">{row.path}</code>
              </span>
              <Details row={row} />
            </div>
            <dl className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <dt className="text-content-muted">客户端 IP</dt>
                <dd>
                  <Ip ip={row.clientIp} />
                </dd>
              </div>
              <div>
                <dt className="text-content-muted">Bridge 来源 IP</dt>
                <dd>
                  <Ip ip={row.bridgeIp} />
                </dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </>
  )
}

export default function RequestAudit({ userId }: { userId: string }) {
  const [period, setPeriod] = useState("1")
  const [source, setSource] = useState("all")
  const [status, setStatus] = useState("all")
  const [termKind, setTermKind] = useState("requestId")
  const [term, setTerm] = useState("")
  const [applied, setApplied] = useState<Filter>({})
  const [cursors, setCursors] = useState<Cursor[]>([null])
  const [failures, setFailures] = useState(false)
  const [searching, setSearching] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [actionError, showError] = useState<unknown>(null)
  const [asOf, setAsOf] = useState<number>()
  const filter = {
    ...applied,
    source: source === "all" ? undefined : source,
    status: status === "all" ? undefined : Number(status),
    failures,
    until: asOf,
  }
  const search = (cursor?: Cursor) => ({
    ...filter,
    since: Date.now() / 1000 - Number(period) * 86400,
    cursor,
  })
  const current = cursors.at(-1) ?? null
  const query = useQuery({
    queryKey: ["request-audit", config.id, userId, period, filter, current],
    queryFn: async ({ signal }) =>
      resultSchema.parse(
        await client.portalAudit("query", signal, search(current)),
      ),
    placeholderData: keepPreviousData,
    gcTime: 0,
    retry: false,
    refetchInterval: current ? false : 5000,
  })
  const data = query.data

  async function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSearching(true)
    showError(null)
    try {
      const value = term.trim()
      if (!value) {
        setApplied({})
      } else if (termKind === "licenseId" || termKind === "machineId") {
        const id = uuid.test(value)
          ? value
          : await (termKind === "licenseId"
              ? findLicense(value)
              : findMachine(value))
        setApplied({ [termKind]: id })
        setTerm("")
      } else {
        setApplied({ [termKind]: value })
      }
      resetPage()
    } catch (error) {
      showError(error)
    } finally {
      setSearching(false)
    }
  }

  function resetPage() {
    setCursors([null])
    setAsOf(undefined)
  }

  async function download() {
    setExporting(true)
    showError(null)
    try {
      const content = await client.portalAudit(
        "export",
        AbortSignal.timeout(120_000),
        search(),
      )
      if (!(content instanceof Blob)) throw new Error("unavailable")
      const url = URL.createObjectURL(content)
      const anchor = document.createElement("a")
      anchor.href = url
      anchor.download = "sahanaz-api-requests.json"
      anchor.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (error) {
      showError(error)
    } finally {
      setExporting(false)
    }
  }

  return (
    <section className="min-w-0 space-y-4 rounded-xl border border-accent bg-background-1 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">实时 API 请求</h2>
          <p className="mt-1 text-xs text-content-muted">
            {current ? "历史分页" : "每 5 秒刷新"} · 保留 30 天 · 北京时间
            {data && " · 采集始于 " + auditDate(data.coverageSince)}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void query.refetch()}
          >
            <RefreshCw />
            刷新
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void download()}
            disabled={exporting || !data}
          >
            <Download />
            {exporting ? "导出中…" : "导出 JSON"}
          </Button>
        </div>
      </div>
      <form
        onSubmit={(event) => void apply(event)}
        className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.6fr)_auto]"
      >
        <AuditSelect
          label="时间范围"
          value={period}
          onChange={(value) => {
            setPeriod(value)
            resetPage()
          }}
          choices={[
            ["1", "最近 24 小时"],
            ["7", "最近 7 天"],
            ["30", "最近 30 天"],
          ]}
        />
        <AuditSelect
          label="请求来源"
          value={source}
          onChange={(value) => {
            setSource(value)
            resetPage()
          }}
          choices={[
            ["all", "全部来源"],
            ["keygen", "Keygen API"],
            ["primary", "Bridge 主入口"],
            ["backup", "Bridge 备用入口"],
          ]}
        />
        <AuditSelect
          label="HTTP 状态"
          value={status}
          onChange={(value) => {
            setStatus(value)
            resetPage()
          }}
          choices={[
            ["all", "全部状态"],
            ...[
              "200",
              "201",
              "204",
              "301",
              "302",
              "400",
              "401",
              "403",
              "404",
              "405",
              "409",
              "422",
              "429",
              "499",
              "500",
              "502",
              "503",
              "504",
            ].map((code) => [code, code] as const),
          ]}
        />
        <AuditSelect
          label="查询字段"
          value={termKind}
          onChange={(value) => {
            setTermKind(value)
            setTerm("")
          }}
          choices={[
            ["requestId", "Request ID"],
            ["clientIp", "客户端 IP"],
            ["bridgeIp", "Bridge 来源 IP"],
            ["licenseId", "卡密或记录编号"],
            ["machineId", "机器码或记录编号"],
            ["deviceFingerprint", "Bridge 设备指纹"],
          ]}
        />
        <Input
          aria-label="查询值"
          placeholder="输入查询值"
          value={term}
          type={termKind === "licenseId" ? "password" : "search"}
          maxLength={512}
          autoComplete="off"
          onChange={(event) => setTerm(event.target.value)}
        />
        <Button type="submit" variant="secondary" disabled={searching}>
          <Search />
          查询
        </Button>
      </form>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-2">
          <Checkbox
            checked={failures}
            onCheckedChange={(value) => {
              setFailures(value === true)
              resetPage()
            }}
          />
          仅显示 HTTP 失败
        </label>
        {!!Object.keys(applied).length && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setTerm("")
              setApplied({})
              resetPage()
              showError(null)
            }}
          >
            清除查询
          </Button>
        )}
      </div>
      {actionError != null && <ErrorText error={actionError} />}
      {query.error && <ErrorText error={query.error} />}
      {query.isPending && (
        <p role="status" className="text-sm text-content-muted">
          正在读取请求…
        </p>
      )}
      {data && <AuditRows rows={data.rows} />}
      {data &&
        (applied.licenseId ||
          applied.machineId ||
          applied.deviceFingerprint) && (
          <section className="space-y-2 rounded-lg border border-accent p-3">
            <h3 className="font-semibold">匹配的授权与设备记录</h3>
            <p className="text-xs text-content-muted">
              来自业务数据库。仅当请求含明确记录编号时，才能在上方定位对应 HTTP
              请求。
            </p>
            {data.business.length ? (
              <ul className="divide-y divide-accent">
                {data.business.map((event) => {
                  const operation = {
                    activation: "设备激活",
                    challenge: "设备认证",
                    lease: "授权会话",
                    asset: "资产授权",
                  }[event.operation]
                  return (
                    <li
                      key={event.operation + event.id}
                      className="flex items-center justify-between gap-3 py-1 text-sm"
                    >
                      <span>
                        {auditDate(event.at)} · {operation}
                      </span>
                      <RequestDetails
                        detail={{
                          at: event.at,
                          operation,
                          source:
                            event.operation === "activation"
                              ? "Keygen"
                              : "Bridge",
                          licenseId: event.licenseId,
                          machineId: event.machineId ?? undefined,
                          deviceFingerprint:
                            event.deviceFingerprint ?? undefined,
                          assetId: event.assetId ?? undefined,
                        }}
                      />
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="text-sm text-content-muted">暂无匹配的业务记录。</p>
            )}
          </section>
        )}
      {data && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-accent pt-3">
          <span className="text-xs text-content-muted">
            第 {cursors.length} 页 · 最后采集 {auditDate(data.updated)}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={cursors.length === 1 || query.isFetching}
              onClick={() => {
                setCursors(cursors.slice(0, -1))
                if (cursors.length === 2) setAsOf(undefined)
              }}
            >
              上一页
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!data.next || query.isFetching}
              onClick={() => {
                if (!current && data.rows[0])
                  setAsOf(Date.parse(data.rows[0].at) / 1000)
                setCursors([...cursors, data.next])
              }}
            >
              下一页
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}

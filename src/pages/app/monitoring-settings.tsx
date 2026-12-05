import PortalHelp from "@/components/portal-help"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { useMonitoringSettings } from "@/hooks/use-monitoring-settings"

export function MonitoringSettings({
  controls,
  ingress,
  databases,
}: {
  controls: ReturnType<typeof useMonitoringSettings>
  ingress?: { label: string; host: string }[]
  databases?: { name: string }[]
}) {
  const { settings, update, setRefresh, storageError } = controls
  const field =
    "min-h-10 min-w-0 rounded-lg border border-accent bg-background px-3 text-sm"
  return (
    <section className="space-y-4 rounded-xl border border-accent bg-background-1 p-4">
      <h2 className="flex items-center gap-1 font-semibold">
        监控设置
        <PortalHelp label="监控设置说明">
          设置立即应用到此浏览器的监控页面。入口顺序仅调整展示，数据库阈值仅标记状态。接口读取服务端已登记的入口和数据库。
        </PortalHelp>
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5 text-sm">
          <label htmlFor="monitoring-refresh">自动刷新</label>
          <Select value={String(settings.refresh)} onValueChange={setRefresh}>
            <SelectTrigger id="monitoring-refresh" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">每 1 分钟</SelectItem>
              <SelectItem value="2">每 2 分钟</SelectItem>
              <SelectItem value="5">每 5 分钟</SelectItem>
              <SelectItem value="0">手动刷新</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {ingress && (
          <div className="grid gap-1.5 text-sm">
            <label htmlFor="monitoring-ingress">优先显示入口</label>
            <Select
              value={
                ingress.some(({ host }) => host === settings.firstIngress)
                  ? `host:${settings.firstIngress}`
                  : "default"
              }
              onValueChange={(value) =>
                update({
                  firstIngress: value === "default" ? "" : value.slice(5),
                })
              }
            >
              <SelectTrigger id="monitoring-ingress" className="w-full min-w-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">按服务器顺序</SelectItem>
                {ingress.map(({ host, label }) => (
                  <SelectItem key={host} value={`host:${host}`}>
                    {label} · {host}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        {databases && (
          <>
            <div className="grid gap-1.5 text-sm">
              <label htmlFor="monitoring-database">显示数据库</label>
              <Select
                value={
                  databases.some(({ name }) => name === settings.database)
                    ? `db:${settings.database}`
                    : "all"
                }
                onValueChange={(value) =>
                  update({ database: value === "all" ? "" : value.slice(3) })
                }
              >
                <SelectTrigger
                  id="monitoring-database"
                  className="w-full min-w-0"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部数据库</SelectItem>
                  {databases.map(({ name }) => (
                    <SelectItem key={name} value={`db:${name}`}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <label className="grid gap-1.5 text-sm">
              连接数提醒阈值（0 为关闭）
              <input
                className={field}
                type="number"
                min={0}
                max={100000}
                step={1}
                value={settings.connectionAlert}
                onChange={(event) => {
                  const value = Number(event.target.value)
                  if (Number.isInteger(value) && value >= 0 && value <= 100000)
                    update({ connectionAlert: value })
                }}
              />
            </label>
          </>
        )}
      </div>
      {storageError && (
        <p role="status" className="text-sm text-content-muted">
          设置已在当前页面生效，浏览器存储不可用。
        </p>
      )}
    </section>
  )
}

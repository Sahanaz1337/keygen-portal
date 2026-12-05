import PortalHelp from "@/components/portal-help"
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
        <label className="grid gap-1.5 text-sm">
          自动刷新
          <select
            className={field}
            value={settings.refresh}
            onChange={(event) => setRefresh(event.target.value)}
          >
            <option value={1}>每 1 分钟</option>
            <option value={2}>每 2 分钟</option>
            <option value={5}>每 5 分钟</option>
            <option value={0}>手动刷新</option>
          </select>
        </label>
        {ingress && (
          <label className="grid gap-1.5 text-sm">
            优先显示入口
            <select
              className={field}
              value={settings.firstIngress}
              onChange={(event) => update({ firstIngress: event.target.value })}
            >
              <option value="">按服务器顺序</option>
              {ingress.map(({ host, label }) => (
                <option key={host} value={host}>
                  {label} · {host}
                </option>
              ))}
            </select>
          </label>
        )}
        {databases && (
          <>
            <label className="grid gap-1.5 text-sm">
              显示数据库
              <select
                className={field}
                value={settings.database}
                onChange={(event) => update({ database: event.target.value })}
              >
                <option value="">全部数据库</option>
                {databases.map(({ name }) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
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

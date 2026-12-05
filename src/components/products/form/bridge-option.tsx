import PortalHelp from "@/components/portal-help"

export default function BridgeOption({
  managed,
  onChange,
}: {
  managed: boolean
  onChange: (managed: boolean) => void
}) {
  return (
    <fieldset className="mx-4 my-3 rounded-xl border border-accent p-3 text-sm">
      <legend className="flex items-center gap-1 px-1 font-semibold">
        接入 Bridge 总控
        <PortalHelp label="接入 Bridge 的影响">
          选择接入后可在 Bridge 产品页查看卡密引用和默认资产。实际资产授予仍由
          Bridge 的产品权益配置决定。
        </PortalHelp>
      </legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {(
          [
            [false, "仅使用 Keygen"],
            [true, "同时接入 Bridge 总控"],
          ] as const
        ).map(([value, label]) => (
          <label
            key={label}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-background-2 px-3"
          >
            <input
              type="radio"
              name="portal-bridge-managed"
              checked={managed === value}
              onChange={() => onChange(value)}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

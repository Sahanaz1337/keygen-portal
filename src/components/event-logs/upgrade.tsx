import { type ReactNode } from "react"

import { Button } from "@/components/ui/button"

import { Lock } from "lucide-react"

import { PRICING_URL } from "@/lib/url"

import { useCloud } from "@/hooks/use-cloud"

import LockedOverlay from "@/components/locked-overlay"

export default function EventLogsUpgrade({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const { isCloud } = useCloud()

  const title = isCloud ? "事件日志需要企业方案" : "事件日志需要企业版"
  const description = isCloud
    ? "企业方案可查看账户的历史事件与操作日志。"
    : "账户历史事件和操作日志需要 Keygen 企业版的数据源。"

  return (
    <LockedOverlay
      className={className}
      icon={<Lock className="size-4" />}
      title={title}
      description={description}
      action={
        <Button size="sm" asChild>
          <a href={PRICING_URL} target="_blank" rel="noreferrer">
            查看价格
          </a>
        </Button>
      }
    >
      {children}
    </LockedOverlay>
  )
}

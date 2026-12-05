import { type ReactNode } from "react"

import { Button } from "@/components/ui/button"

import { Lock } from "lucide-react"

import { PRICING_URL } from "@/lib/url"

import { useCloud } from "@/hooks/use-cloud"

import LockedOverlay from "@/components/locked-overlay"

export default function RequestLogsUpgrade({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const { isCloud } = useCloud()

  const title = isCloud ? "请求日志需要企业方案" : "请求日志需要企业版"
  const description = "查看历史请求记录需要请求日志数据源。"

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

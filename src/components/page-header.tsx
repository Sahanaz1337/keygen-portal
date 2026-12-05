import { PropsWithChildren } from "react"

import { cn } from "@/lib/utils"
import { portalLabel } from "@/lib/portal-labels"

interface PageHeaderProps {
  title?: string
  className?: string
}

export default function PageHeader({
  title,
  className,
  children,
}: PropsWithChildren<PageHeaderProps>) {
  return (
    <header
      className={cn(
        "portal-page-header",
        className,
      )}
    >
      {title && (
        <h1 className="flex-1 font-semibold text-content-muted">{portalLabel(title)}</h1>
      )}

      {children}
    </header>
  )
}

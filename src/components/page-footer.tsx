import { cn } from "@/lib/utils"

interface PageFooterProps {
  className?: string
  children: React.ReactNode
}

export default function PageFooter({
  className,
  children,
}: PageFooterProps): React.ReactNode {
  return (
    <footer
      className={cn(
        "flex flex-wrap items-center justify-end gap-3 border-t border-border px-4 py-3",
        className,
      )}
    >
      {children}
    </footer>
  )
}

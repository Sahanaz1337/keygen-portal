import { CircleAlert } from "lucide-react"
import type { ReactNode } from "react"

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

export default function PortalHelp({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className="inline-grid size-9 shrink-0 place-items-center rounded-full text-content-muted hover:bg-accent focus-visible:outline-2 md:size-7"
        >
          <CircleAlert className="size-4" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="max-w-[calc(100vw-2rem)] text-sm"
      >
        {children}
      </PopoverContent>
    </Popover>
  )
}

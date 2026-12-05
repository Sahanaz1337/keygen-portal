import { Button } from "@/components/ui/button"

import SidebarNoticeCard from "./card"

type SidebarNoticeNewVersionProps = {
  onReload: () => void
}

export default function SidebarNoticeNewVersion({
  onReload,
}: SidebarNoticeNewVersionProps) {
  return (
    <SidebarNoticeCard
      title="有新版本可用"
      description="刷新页面以使用最新版本。"
    >
      <Button size="sm" onClick={onReload}>
        刷新
      </Button>
    </SidebarNoticeCard>
  )
}

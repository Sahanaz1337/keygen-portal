import { createFileRoute } from "@tanstack/react-router"

import { titleHead } from "@/lib/document-title"
import { requirePortalAdmin } from "@/lib/portal-admin"
import OperationsPage from "@/pages/app/operations"

export const Route = createFileRoute("/$accountId/app/bridge")({
  head: titleHead("Bridge 入口与监控"),
  beforeLoad: requirePortalAdmin,
  component: () => <OperationsPage view="bridge" />,
})

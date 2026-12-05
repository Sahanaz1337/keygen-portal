import { createFileRoute } from "@tanstack/react-router"

import { titleHead } from "@/lib/document-title"
import { requirePortalAdmin } from "@/lib/portal-admin"
import OperationsPage from "@/pages/app/operations"

export const Route = createFileRoute("/$accountId/app/postgres-settings")({
  head: titleHead("PostgreSQL 监控设置"),
  beforeLoad: requirePortalAdmin,
  component: () => <OperationsPage view="postgres-settings" />,
})

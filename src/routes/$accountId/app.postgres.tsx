import { createFileRoute } from "@tanstack/react-router"

import { titleHead } from "@/lib/document-title"
import { requirePortalAdmin } from "@/lib/portal-admin"
import OperationsPage from "@/pages/app/operations"

export const Route = createFileRoute("/$accountId/app/postgres")({
  head: titleHead("PostgreSQL 数据库状态"),
  beforeLoad: requirePortalAdmin,
  component: () => <OperationsPage view="postgres" />,
})

import { createFileRoute } from "@tanstack/react-router"

import { titleHead } from "@/lib/document-title"
import OperationsPage from "@/pages/app/operations"
import { requirePortalAdmin } from "@/lib/portal-admin"

export const Route = createFileRoute("/$accountId/app/operations")({
  head: titleHead("Operations"),
  component: OperationsPage,
  beforeLoad: requirePortalAdmin,
})

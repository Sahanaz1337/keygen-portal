import { createFileRoute } from "@tanstack/react-router"

import { titleHead } from "@/lib/document-title"
import { requirePortalAdmin } from "@/lib/portal-admin"
import OperationsPage from "@/pages/app/operations"

export const Route = createFileRoute("/$accountId/app/bridge-products")({
  head: titleHead("Bridge 产品接入"),
  beforeLoad: requirePortalAdmin,
  component: () => <OperationsPage view="bridge-products" />,
})

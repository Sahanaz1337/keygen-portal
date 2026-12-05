import { createFileRoute, notFound } from "@tanstack/react-router"

import { titleHead } from "@/lib/document-title"
import OperationsPage from "@/pages/app/operations"
import { currentUserQueryOptions } from "@/queries/users"
import { UserRole } from "@/types/users"

export const Route = createFileRoute("/$accountId/app/operations")({
  head: titleHead("Operations"),
  component: OperationsPage,
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(
      currentUserQueryOptions(),
    )
    if (me.attributes.role !== UserRole.Admin) throw notFound()
  },
})

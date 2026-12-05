import { notFound } from "@tanstack/react-router"

import { currentUserQueryOptions } from "@/queries/users"
import { UserRole } from "@/types/users"
import type { QueryClient } from "@tanstack/react-query"

export async function requirePortalAdmin({
  context,
}: {
  context: { queryClient: QueryClient }
}) {
  const me = await context.queryClient.ensureQueryData(
    currentUserQueryOptions(),
  )
  if (me.attributes.role !== UserRole.Admin) {
    notFound({ throw: true })
  }
}

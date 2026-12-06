import { useQuery, type QueryClient } from "@tanstack/react-query"

import { usePermissions } from "@/hooks/use-permissions"
import client from "@/keygen/client"
import config from "@/keygen/config"
import { useGetCurrentUser } from "@/queries/users"
import type { Product } from "@/types/products"
import { UserRole } from "@/types/users"

export const bridgeProductMetadataKey = "portalBridgeManaged"

export const portalOperationsKey = (userId?: string) =>
  ["portal-operations", config.id, userId] as const

export const readPortalOperations = ({ signal }: { signal: AbortSignal }) =>
  client.readPortalOperations(signal)

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

export function isBridgeManaged(product: Product) {
  const value = product.attributes.metadata?.[bridgeProductMetadataKey]
  return value === true || value === "true"
}

export function useBridgeProductAccess(
  open: boolean,
  permission: "product.create" | "product.update",
) {
  const { data: user } = useGetCurrentUser()
  const { can } = usePermissions()
  const allowed =
    config.isCE &&
    !config.isDemo &&
    import.meta.env.VITE_PORTAL_BRIDGE_PRODUCTS !== "false" &&
    user?.attributes.role === UserRole.Admin &&
    can(permission)
  const operations = useQuery({
    queryKey: portalOperationsKey(user?.id),
    queryFn: readPortalOperations,
    select: (snapshot) =>
      isRecord(snapshot) && Array.isArray(snapshot.bridgeProducts),
    enabled: open && allowed,
    retry: false,
    staleTime: 60_000,
  })
  return allowed && operations.data === true
}

export async function updatePortalBridgeProduct(
  cache: QueryClient,
  product: Product,
) {
  const queryKey = ["portal-operations", config.id]
  await cache.cancelQueries({ queryKey })
  cache.setQueriesData({ queryKey }, (snapshot: unknown) => {
    if (!isRecord(snapshot) || !Array.isArray(snapshot.bridgeProducts))
      return snapshot
    return {
      ...snapshot,
      bridgeProducts: snapshot.bridgeProducts.map((record: unknown) =>
        isRecord(record) && record.id === product.id
          ? { ...record, managed: isBridgeManaged(product) }
          : record,
      ),
    }
  })
}

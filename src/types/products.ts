import { APIResponse, Resource, Relationship, Linkage } from "@/types/api"
import { Writable } from "@/types/utility"
import type { Permission } from "@/types/users"

export enum ProductErrorCode {
  CodeTaken = "CODE_TAKEN",
}

export enum ProductMode {
  View = "view",
  Edit = "edit",
  Create = "create",
}

export enum ProductView {
  List = "list",
  Details = "details",
}

export enum DistributionStrategy {
  Licensed = "LICENSED",
  Open = "OPEN",
  Closed = "CLOSED",
}

export type ProductAttributes = {
  name: string
  code: string
  distributionStrategy: DistributionStrategy
  url: string
  platforms: string[]
  permissions: string[] | null
  metadata: Record<string, unknown>
  created: string
  updated: string
}

export type ProductRelationships = {
  account: Relationship<Linkage<"accounts">>
  environment: Relationship<Linkage<"environments"> | null>
  policies: Relationship<Linkage<"policies">[]>
  licenses: Relationship<Linkage<"licenses">[]>
  machines: Relationship<Linkage<"machines">[]>
  users: Relationship<Linkage<"users">[]>
  tokens: Relationship<Linkage<"tokens">[]>
}

export type Product = Resource<
  "products",
  ProductAttributes,
  ProductRelationships
>

export type ProductResponse = APIResponse<Product>
export type ProductsListResponse = APIResponse<Product[]>

export const ProductAttributeDescriptions: Readonly<
  Record<keyof Writable<ProductAttributes>, string>
> = {
  name: "用于显示的产品名称。",
  code: "可使用此代码查询产品。",
  distributionStrategy: "控制版本的分发方式。",
  url: "",
  platforms: "",
  permissions: "产品具备的权限。",
  metadata: "使用键值对为产品保存补充信息。",
} as const

export const ProductFormFieldDescriptions: typeof ProductAttributeDescriptions =
  {
    ...ProductAttributeDescriptions,
  }

export const ProductCreateFormFieldDescriptions: typeof ProductFormFieldDescriptions =
  {
    ...ProductFormFieldDescriptions,
    permissions: "产品具备的权限。留空使用默认权限。",
  }

export const ProductEditFormFieldDescriptions: typeof ProductFormFieldDescriptions =
  {
    ...ProductFormFieldDescriptions,
  }

export const DistributionStrategyDescriptions: Readonly<
  Record<DistributionStrategy, string>
> = {
  [DistributionStrategy.Licensed]:
    "持有有效授权的用户可以访问版本与发行文件，并须通过 API 验证。",
  [DistributionStrategy.Open]:
    "所有用户均可访问版本，无需 API 验证。适用于公开下载和开源项目。",
  [DistributionStrategy.Closed]:
    "只有管理员可通过 API 访问版本。下载链接由服务器生成。",
} as const

export const DistributionStrategyLabels: Readonly<
  Record<DistributionStrategy, string>
> = {
  [DistributionStrategy.Licensed]: "需要授权",
  [DistributionStrategy.Open]: "公开",
  [DistributionStrategy.Closed]: "仅管理员",
} as const

export const ProductPermissions: readonly Permission[] = [
  "account.read",
  "arch.read",
  "artifact.create",
  "artifact.delete",
  "artifact.read",
  "artifact.update",
  "channel.read",
  "component.create",
  "component.delete",
  "component.read",
  "component.update",
  "constraint.read",
  "engine.read",
  "entitlement.read",
  "group.create",
  "group.delete",
  "group.licenses.read",
  "group.machines.read",
  "group.owners.attach",
  "group.owners.detach",
  "group.owners.read",
  "group.read",
  "group.update",
  "group.users.read",
  "key.read",
  "key.create",
  "key.delete",
  "key.update",
  "license.check-in",
  "license.check-out",
  "license.create",
  "license.delete",
  "license.entitlements.attach",
  "license.entitlements.detach",
  "license.group.update",
  "license.owner.update",
  "license.policy.update",
  "license.read",
  "license.reinstate",
  "license.renew",
  "license.revoke",
  "license.suspend",
  "license.tokens.generate",
  "license.update",
  "license.usage.decrement",
  "license.usage.increment",
  "license.usage.reset",
  "license.users.attach",
  "license.users.detach",
  "license.user.update",
  "license.validate",
  "machine.check-out",
  "machine.create",
  "machine.delete",
  "machine.group.update",
  "machine.heartbeat.ping",
  "machine.heartbeat.reset",
  "machine.owner.update",
  "machine.proofs.generate",
  "machine.read",
  "machine.update",
  "package.create",
  "package.delete",
  "package.read",
  "package.update",
  "platform.read",
  "policy.create",
  "policy.delete",
  "policy.entitlements.attach",
  "policy.entitlements.detach",
  "policy.pool.pop",
  "policy.read",
  "policy.update",
  "process.create",
  "process.delete",
  "process.heartbeat.ping",
  "process.read",
  "process.update",
  "product.read",
  "product.update",
  "release.constraints.attach",
  "release.constraints.detach",
  "release.create",
  "release.delete",
  "release.download",
  "release.package.update",
  "release.publish",
  "release.read",
  "release.update",
  "release.upgrade",
  "release.upload",
  "release.yank",
  "token.generate",
  "token.read",
  "token.regenerate",
  "token.revoke",
  "user.ban",
  "user.create",
  "user.delete",
  "user.group.update",
  "user.read",
  "user.tokens.generate",
  "user.unban",
  "user.update",
  "webhook-endpoint.create",
  "webhook-endpoint.delete",
  "webhook-endpoint.read",
  "webhook-endpoint.update",
  "webhook-event.read",
]

export const KnownPlatforms = ["Windows", "macOS", "Linux", "iOS", "Android"]

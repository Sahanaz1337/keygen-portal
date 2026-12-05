import { APIResponse, Resource, Relationship, Linkage } from "@/types/api"
import { Writable } from "@/types/utility"

export enum ReleaseMode {
  View = "view",
  Edit = "edit",
  Create = "create",
}

export enum ReleaseView {
  List = "list",
  Details = "details",
}

export enum ReleaseStatus {
  Draft = "DRAFT",
  Published = "PUBLISHED",
  Yanked = "YANKED",
}

export enum ReleaseChannel {
  Stable = "stable",
  Rc = "rc",
  Beta = "beta",
  Alpha = "alpha",
  Dev = "dev",
}

export type Semver = {
  major: number
  minor: number
  patch: number
  prerelease: string | null
  build: string | null
}

export type ReleaseAttributes = {
  name: string | null
  description: string | null
  channel: ReleaseChannel
  status: ReleaseStatus
  tag: string | null
  version: string
  semver: Semver
  metadata: Record<string, unknown>
  created: string
  updated: string
  backdated: string | null
  yanked: string | null
}

export type ReleaseRelationships = {
  account: Relationship<Linkage<"accounts">>
  environment: Relationship<Linkage<"environments"> | null>
  product: Relationship<Linkage<"products">>
  package: Relationship<Linkage<"packages">>
  constraints: Relationship<Linkage<"constraints">[]>
}

export type Release = Resource<
  "releases",
  ReleaseAttributes,
  ReleaseRelationships
>

export type ReleaseResponse = APIResponse<Release>
export type ReleasesListResponse = APIResponse<Release[]>

export type ReleaseFilters = {
  status?: string
  channel?: string
  product?: string
  package?: string
  engine?: string
  entitlements?: string[]
}

export type ReleaseConstraintRelationships = {
  account: Relationship<Linkage<"accounts">>
  release: Relationship<Linkage<"releases">>
  entitlement: Relationship<Linkage<"entitlements">>
}

export type ReleaseConstraint = Resource<
  "constraints",
  Record<string, never>,
  ReleaseConstraintRelationships
>

export type ReleaseConstraintListResponse = APIResponse<ReleaseConstraint[]>

export const ReleaseAttributeDescriptions: Readonly<
  Record<keyof Writable<ReleaseAttributes>, string>
> = {
  name: "发行版本的显示名称。",
  description: "填写更新日志及其他发行说明。",
  channel: "选择稳定版、候选版、公测版、内测版或开发版。",
  status: "发行状态包括草稿、已发布和已撤回。草稿与已撤回版本对持证用户隐藏。",
  tag: "按标签查找发行版本。",
  version: "发行版本号。",
  semver: "由语义化版本号拆分出的各部分。",
  metadata:
    "保存用于验证下载完整性的 SHA-256、SHA-512 校验值，也可记录发行说明。",
  backdated:
    "发行版本追溯生效的时间。可配合授权到期策略，让符合条件的到期授权获得新的补丁版本。",
  yanked: "发行版本撤回的时间。",
} as const

export const ReleaseFormFieldDescriptions: Readonly<
  typeof ReleaseAttributeDescriptions & {
    product: string
    constraints: string
    packages: string
  }
> = {
  ...ReleaseAttributeDescriptions,
  tag: "用于查找版本的标签，可用 latest、app@latest 或校验值。同一产品及软件包内须唯一。",
  version:
    "使用语义化版本号，例如 1.2.3 或 1.2.3-beta.1，省略 v 前缀。同一产品内须唯一，可含预发行标识和构建信息。",
  product: "发行版本所属的产品。",
  constraints: "只向拥有指定权益的许可证开放此版本。",
  packages: "发行版本所属的软件包。",
}

export const ReleaseCreateFormFieldDescriptions: typeof ReleaseFormFieldDescriptions =
  {
    ...ReleaseFormFieldDescriptions,
  }

export const ReleaseEditFormFieldDescriptions: typeof ReleaseFormFieldDescriptions =
  {
    ...ReleaseFormFieldDescriptions,
  }

export const ReleaseChannelDescriptions: Readonly<
  Record<ReleaseChannel, string>
> = {
  [ReleaseChannel.Stable]: "适用于正式生产环境的发行版本。",
  [ReleaseChannel.Rc]: "用于最终验证的候选版本。",
  [ReleaseChannel.Beta]: "面向较大范围开放测试的版本。",
  [ReleaseChannel.Alpha]: "供早期验证的内测版本。",
  [ReleaseChannel.Dev]: "供团队内部使用的开发版本。",
} as const

export const ReleaseChannelLabels: Readonly<Record<ReleaseChannel, string>> = {
  [ReleaseChannel.Stable]: "稳定版",
  [ReleaseChannel.Rc]: "候选版",
  [ReleaseChannel.Beta]: "公测版",
  [ReleaseChannel.Alpha]: "内测版",
  [ReleaseChannel.Dev]: "开发版",
} as const

export const ReleaseStatusDescriptions: Readonly<
  Record<ReleaseStatus, string>
> = {
  [ReleaseStatus.Draft]: "发行仍是草稿，持证用户暂时无法访问。",
  [ReleaseStatus.Published]: "发行已发布，符合授权条件的用户可访问。",
  [ReleaseStatus.Yanked]: "发行已撤回，持证用户无法访问。",
} as const

export const ReleaseStatusLabels: Readonly<Record<ReleaseStatus, string>> = {
  [ReleaseStatus.Draft]: "草稿",
  [ReleaseStatus.Published]: "已发布",
  [ReleaseStatus.Yanked]: "已撤回",
} as const

export const ReleaseStatusVariants: Readonly<
  Record<
    ReleaseStatus,
    "default" | "secondary" | "destructive" | "outline" | "disabled"
  >
> = {
  [ReleaseStatus.Draft]: "secondary",
  [ReleaseStatus.Published]: "secondary",
  [ReleaseStatus.Yanked]: "disabled",
} as const

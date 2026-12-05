import { APIResponse, Resource, Relationship, Linkage } from "@/types/api"
import { Writable } from "@/types/utility"

export enum ArtifactMode {
  View = "view",
  Edit = "edit",
  Create = "create",
}

export enum ArtifactView {
  List = "list",
  Details = "details",
}

export enum ArtifactStatus {
  Waiting = "WAITING",
  Uploaded = "UPLOADED",
  Failed = "FAILED",
}

export type ArtifactAttributes = {
  filename: string
  filetype: string | null
  filesize: number | null
  platform: string | null
  arch: string | null
  status: ArtifactStatus
  signature: string | null
  checksum: string | null
  metadata: Record<string, unknown>
  created: string
  updated: string
}

export type ArtifactRelationships = {
  account: Relationship<Linkage<"accounts">>
  environment: Relationship<Linkage<"environments">>
  release: Relationship<Linkage<"releases">>
}

export type Artifact = Resource<
  "artifacts",
  ArtifactAttributes,
  ArtifactRelationships
>

export type ArtifactResponse = APIResponse<Artifact>
export type ArtifactsListResponse = APIResponse<Artifact[]>

export type ArtifactFilters = {
  product?: string
  release?: string
  channel?: string
  filetype?: string
  platform?: string
  arch?: string
  status?: string
}

export const ArtifactAttributeDescriptions: Readonly<
  Record<keyof Writable<ArtifactAttributes>, string>
> = {
  filename: "发行文件的名称。",
  filetype: "发行文件的类型。",
  filesize: "以字节计的文件大小。",
  platform: "文件适用的平台。",
  arch: "文件适用的处理器架构。",
  status: "文件当前上传状态。",
  signature: "发行文件的签名。",
  checksum: "发行文件的校验值。",
  metadata: "发行文件的附加信息。",
} as const

export const ArtifactFormFieldDescriptions: Readonly<
  typeof ArtifactAttributeDescriptions & {
    releaseId: string
  }
> = {
  ...ArtifactAttributeDescriptions,
  filename: "文件名称在同一发行版本中须唯一。",
  filetype:
    "文件类型应与扩展名一致。没有扩展名时可使用 bin 等类型。复合扩展名可完整填写，例如 tar.gz。",
  platform: "文件适用的平台，例如 darwin。",
  arch: "文件适用的架构，例如 amd64。",
  signature:
    "供外部验证工具使用的签名。例如，Keygen 命令行工具使用无填充 Base64 编码的 Ed25519ph 签名。",
  checksum:
    "供外部验证工具使用的校验值。例如，Keygen 命令行工具使用无填充 Base64 编码的 SHA-512 校验值。",
  metadata:
    "可保存 SHA-256、SHA-512 等校验值、requiresPython 等引擎参数或备注。",
  releaseId: "文件所属的发行版本。",
}

export const ArtifactCreateFormFieldDescriptions: typeof ArtifactFormFieldDescriptions =
  {
    ...ArtifactFormFieldDescriptions,
  }

export const ArtifactEditFormFieldDescriptions: typeof ArtifactFormFieldDescriptions =
  {
    ...ArtifactFormFieldDescriptions,
  }

export const ArtifactStatusDescriptions: Readonly<
  Record<ArtifactStatus, string>
> = {
  [ArtifactStatus.Waiting]:
    "等待上传。若一小时内未完成，状态会变为失败，并在二十四小时后清理。",
  [ArtifactStatus.Uploaded]: "文件已上传，可访问。",
  [ArtifactStatus.Failed]: "上传失败，记录将在二十四小时后清理。",
} as const

export const ArtifactStatusLabels: Readonly<Record<ArtifactStatus, string>> = {
  [ArtifactStatus.Waiting]: "等待上传",
  [ArtifactStatus.Uploaded]: "已上传",
  [ArtifactStatus.Failed]: "失败",
} as const

export const ArtifactStatusVariants: Readonly<
  Record<
    ArtifactStatus,
    | "default"
    | "secondary"
    | "destructive"
    | "warning"
    | "success"
    | "outline"
    | "disabled"
  >
> = {
  [ArtifactStatus.Waiting]: "disabled",
  [ArtifactStatus.Uploaded]: "success",
  [ArtifactStatus.Failed]: "destructive",
} as const

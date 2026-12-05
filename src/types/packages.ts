import { APIResponse, Resource, Relationship, Linkage } from "@/types/api"
import { Writable } from "@/types/utility"

export enum PackageMode {
  View = "view",
  Edit = "edit",
  Create = "create",
}

export enum PackageView {
  List = "list",
  Details = "details",
}

export enum PackageEngine {
  PyPI = "pypi",
  Tauri = "tauri",
  RubyGems = "rubygems",
  Npm = "npm",
  OCI = "oci",
  Raw = "raw",
}

export type PackageAttributes = {
  name: string
  key: string
  engine: PackageEngine | null
  metadata: Record<string, unknown>
  created: string
  updated: string
}

export type PackageRelationships = {
  account: Relationship<Linkage<"accounts">>
  environment: Relationship<Linkage<"environments"> | null>
  product: Relationship<Linkage<"products">>
}

export type Package = Resource<
  "packages",
  PackageAttributes,
  PackageRelationships
>

export type PackageResponse = APIResponse<Package>
export type PackagesListResponse = APIResponse<Package[]>

export type PackageFilters = {
  product?: string
  engine?: string
}

export const PackageAttributeDescriptions: Readonly<
  Record<keyof Writable<PackageAttributes>, string>
> = {
  name: "软件包的显示名称。",
  key: "软件包的标识符。",
  engine:
    "用于分发软件包的引擎，可选 PyPI、Tauri、RubyGems、npm、OCI 或其他类型。",
  metadata: "保存软件包的附加信息，可用于记录或展示。",
} as const

export const PackageFormFieldDescriptions: Readonly<
  typeof PackageAttributeDescriptions & {
    product: string
  }
> = {
  ...PackageAttributeDescriptions,
  key: "同一产品内唯一的软件包标识符。",
  product: "软件包所属的产品。",
}

export const PackageCreateFormFieldDescriptions: typeof PackageFormFieldDescriptions =
  {
    ...PackageFormFieldDescriptions,
  }

export const PackageEditFormFieldDescriptions: typeof PackageFormFieldDescriptions =
  {
    ...PackageFormFieldDescriptions,
  }

export const PackageEngineDescriptions: Readonly<
  Record<PackageEngine, string>
> = {
  [PackageEngine.PyPI]: "通过 PyPI 软件包接口发布和安装 Python 软件包。",
  [PackageEngine.Tauri]:
    "用于 Tauri 桌面应用，通过分发接口支持应用内自动更新。",
  [PackageEngine.RubyGems]: "通过 RubyGems 接口分发和安装 Ruby 软件包。",
  [PackageEngine.Npm]: "通过 npm 软件包接口分发和安装 JavaScript 软件包。",
  [PackageEngine.OCI]:
    "通过 OCI 镜像仓库分发容器镜像，支持 Docker 等兼容工具。",
  [PackageEngine.Raw]: "通过分发接口提供二进制文件、压缩包、文档或脚本等。",
} as const

export const PackageEngineLabels: Readonly<Record<PackageEngine, string>> = {
  [PackageEngine.PyPI]: "PyPI",
  [PackageEngine.Tauri]: "Tauri",
  [PackageEngine.RubyGems]: "RubyGems",
  [PackageEngine.Npm]: "npm",
  [PackageEngine.OCI]: "OCI",
  [PackageEngine.Raw]: "其他",
} as const

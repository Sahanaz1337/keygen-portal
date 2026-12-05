import { useMemo } from "react"

import { Badge } from "@/components/ui/badge"

import {
  Artifact,
  ArtifactStatusLabels,
  ArtifactStatusVariants,
} from "@/types/artifacts"

import { formatByteSize } from "@/lib/bytes"
import { createTableColumnHelper } from "@/lib/tables"

import * as Tables from "@/components/tables"
import { TimestampCell } from "@/components/timestamp"
import ClipboardButton from "@/components/clipboard-button"

const column = createTableColumnHelper<Artifact>()

export function useArtifactTableColumns() {
  const columns = useMemo(
    () => [
      column.id({
        header: "ID",
        cell: (info) => <ClipboardButton value={info.getValue()} />,
      }),
      column.attr("filename", {
        header: "文件名",
      }),
      column.attr("filetype", {
        header: "文件类型",
      }),
      column.attr("filesize", {
        header: "文件大小",
        cell: (info) => {
          const value = info.getValue()
          if (value == null) return <Tables.EmptyCell />
          return formatByteSize(value)
        },
      }),
      column.attr("platform", {
        header: "平台",
      }),
      column.attr("arch", {
        header: "架构",
      }),
      column.attr("status", {
        header: "状态",
        cell: (info) => {
          const status = info.getValue()
          return (
            <Badge variant={ArtifactStatusVariants[status]}>
              {ArtifactStatusLabels[status]}
            </Badge>
          )
        },
      }),
      column.attr("created", {
        header: "创建时间",
        cell: (info) => <TimestampCell value={info.getValue()} />,
        sortingFn: "datetime",
      }),
      column.attr("updated", {
        header: "更新时间",
        cell: (info) => <TimestampCell value={info.getValue()} />,
        sortingFn: "datetime",
      }),
    ],
    [],
  )

  return columns
}

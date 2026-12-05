import { useMemo } from "react"

import { Package, PackageEngineLabels } from "@/types/packages"
import { createTableColumnHelper } from "@/lib/tables"

import * as Tables from "@/components/tables"
import { TimestampCell } from "@/components/timestamp"
import ClipboardButton from "@/components/clipboard-button"

const column = createTableColumnHelper<Package>()

export function usePackageTableColumns() {
  const columns = useMemo(
    () => [
      column.id({
        header: "ID",
        cell: (info) => <ClipboardButton value={info.getValue()} />,
      }),
      column.attr("name", {
        header: "名称",
      }),
      column.attr("key", {
        header: "卡密",
      }),
      column.attr("engine", {
        header: "引擎",
        cell: (info) => {
          const value = info.getValue()
          if (!value) return <Tables.EmptyCell />
          return PackageEngineLabels[value]
        },
      }),
      column.rel("product", {
        sortingFn: "alphanumeric",
        header: "产品",
        cell: (info) => <Tables.ProductCell id={info.getValue()?.data?.id} />,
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

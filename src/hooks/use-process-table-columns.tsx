import { useMemo } from "react"

import { Process } from "@/types/processes"

import { createTableColumnHelper } from "@/lib/tables"

import * as Tables from "@/components/tables"
import { TimestampCell } from "@/components/timestamp"
import ClipboardButton from "@/components/clipboard-button"

const column = createTableColumnHelper<Process>()

export function useProcessTableColumns() {
  const columns = useMemo(
    () => [
      column.id({
        header: "ID",
        cell: (info) => <ClipboardButton value={info.getValue()} />,
      }),
      column.attr("pid", {
        header: "进程 ID",
        cell: (info) => (
          <ClipboardButton
            value={info.getValue()}
            truncateStyle="middle"
            maxLength={12}
          />
        ),
      }),
      column.rel("machine", {
        sortingFn: "alphanumeric",
        header: "设备",
        cell: (info) => <Tables.MachineCell id={info.getValue()?.data?.id} />,
      }),
      column.rel("license", {
        sortingFn: "alphanumeric",
        header: "卡密",
        cell: (info) => <Tables.LicenseCell id={info.getValue()?.data?.id} />,
      }),
      column.rel("product", {
        sortingFn: "alphanumeric",
        header: "产品",
        cell: (info) => <Tables.ProductCell id={info.getValue()?.data?.id} />,
      }),
      column.attr("created", {
        sortingFn: "datetime",
        header: "创建时间",
        cell: (info) => <TimestampCell value={info.getValue()} />,
      }),
      column.attr("updated", {
        sortingFn: "datetime",
        header: "更新时间",
        cell: (info) => <TimestampCell value={info.getValue()} />,
      }),
    ],
    [],
  )

  return columns
}

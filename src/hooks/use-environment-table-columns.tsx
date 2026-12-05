import { useMemo } from "react"

import { Environment } from "@/types/environments"
import { createTableColumnHelper } from "@/lib/tables"
import ClipboardButton from "@/components/clipboard-button"

const column = createTableColumnHelper<Environment>()

export function useEnvironmentTableColumns() {
  const columns = useMemo(
    () => [
      column.id({
        header: "ID",
        cell: (info) => <ClipboardButton value={info.getValue()} />,
      }),
      column.attr("name", {
        header: "名称",
      }),
      column.attr("code", {
        header: "代码",
      }),
      column.attr("isolationStrategy", {
        header: "隔离策略",
      }),
    ],
    [],
  )

  return columns
}

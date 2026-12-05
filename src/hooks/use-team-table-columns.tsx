import { useMemo } from "react"

import { User, UserRoleLabels } from "@/types/users"

import { createTableColumnHelper } from "@/lib/tables"

import * as Tables from "@/components/tables"
import { TimestampCell } from "@/components/timestamp"
import ClipboardButton from "@/components/clipboard-button"

const column = createTableColumnHelper<User>()

export function useTeamTableColumns() {
  const columns = useMemo(
    () => [
      column.id({
        header: "ID",
        cell: (info) => <ClipboardButton value={info.getValue()} />,
      }),
      column.attr("fullName", {
        header: "名称",
      }),
      column.attr("email", {
        header: "电子邮箱",
      }),
      column.attr("role", {
        header: "角色",
        cell: (info) => {
          const role = info.getValue()
          return UserRoleLabels[role] ?? role
        },
      }),
      column.rel("secondFactors", {
        header: "2FA",
        cell: (info) => {
          const row = info.row.original
          return <Tables.SecondFactorCell userId={row.id} />
        },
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

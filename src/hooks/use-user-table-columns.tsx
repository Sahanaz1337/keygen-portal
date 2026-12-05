import { useMemo } from "react"

import { Badge } from "@/components/ui/badge"

import {
  User,
  UserRoleLabels,
  UserStatusLabels,
  UserStatusVariants,
} from "@/types/users"

import { createTableColumnHelper } from "@/lib/tables"

import { TimestampCell } from "@/components/timestamp"
import ClipboardButton from "@/components/clipboard-button"

const column = createTableColumnHelper<User>()

export function useUserTableColumns() {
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
      column.attr("status", {
        header: "状态",
        cell: (info) => {
          const status = info.getValue()
          return (
            <Badge variant={UserStatusVariants[status]}>
              {UserStatusLabels[status]}
            </Badge>
          )
        },
      }),
      column.attr("role", {
        header: "角色",
        cell: (info) => {
          const role = info.getValue()
          return UserRoleLabels[role] || role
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

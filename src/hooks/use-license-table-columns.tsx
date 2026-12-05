import { useMemo } from "react"

import { Badge } from "@/components/ui/badge"

import {
  License,
  LicenseStatusLabels,
  LicenseStatusVariants,
} from "@/types/licenses"

import { createTableColumnHelper } from "@/lib/tables"

import * as Tables from "@/components/tables"
import { TimestampCell } from "@/components/timestamp"
import ClipboardButton from "@/components/clipboard-button"

const column = createTableColumnHelper<License>()

export function useLicenseTableColumns() {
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
        cell: (info) => (
          <ClipboardButton
            value={info.getValue()}
            truncateStyle="middle"
            maxLength={12}
          />
        ),
      }),
      column.attr("status", {
        header: "状态",
        cell: (info) => {
          const status = info.getValue()
          return (
            <Badge variant={LicenseStatusVariants[status]}>
              {LicenseStatusLabels[status]}
            </Badge>
          )
        },
      }),
      column.rel("policy", {
        sortingFn: "alphanumeric",
        header: "授权策略",
        cell: (info) => <Tables.PolicyCell id={info.getValue()?.data?.id} />,
      }),
      column.rel("product", {
        sortingFn: "alphanumeric",
        header: "产品",
        cell: (info) => <Tables.ProductCell id={info.getValue()?.data?.id} />,
      }),
      column.rel("owner", {
        sortingFn: "alphanumeric",
        header: "所有者",
        cell: (info) => <Tables.UserCell id={info.getValue()?.data?.id} />,
      }),
      column.attr("expiry", {
        sortingFn: "datetime",
        header: "到期时间",
        cell: (info) => {
          const value = info.getValue()
          if (!value) return <Tables.EmptyCell label="从未" />
          return <TimestampCell value={value} />
        },
      }),
      column.attr("created", {
        sortingFn: "datetime",
        header: "创建时间",
        cell: (info) => <TimestampCell value={info.getValue()} />,
      }),
    ],
    [],
  )

  return columns
}

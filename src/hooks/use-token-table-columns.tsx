import { useMemo } from "react"

import { Badge } from "@/components/ui/badge"

import { Token, TokenKindLabels } from "@/types/tokens"

import { createTableColumnHelper } from "@/lib/tables"
import { isCurrentToken } from "@/lib/auth"

import * as Tables from "@/components/tables"
import { TimestampCell } from "@/components/timestamp"
import ClipboardButton from "@/components/clipboard-button"

const column = createTableColumnHelper<Token>()

export function useTokenTableColumns() {
  return useMemo(
    () => [
      column.id({
        header: "ID",
        cell: (info) => <ClipboardButton value={info.getValue()} />,
      }),
      column.attr("kind", {
        header: "Type",
        cell: (info) => {
          const kind = info.getValue()
          return (
            <div className="flex items-center gap-2">
              <Badge variant="secondary">{TokenKindLabels[kind] ?? kind}</Badge>
              {isCurrentToken(info.row.original.id) && (
                <Badge variant="success">当前</Badge>
              )}
            </div>
          )
        },
      }),
      column.attr("name", {
        header: "名称",
      }),
      column.rel("bearer", {
        header: "持有者",
        enableSorting: false,
        cell: (info) => (
          <Tables.PolymorphicBearerCell linkage={info.getValue()?.data} />
        ),
      }),
      column.attr("expiry", {
        sortingFn: "datetime",
        header: "到期时间",
        cell: (info) => {
          const value = info.getValue()
          return value ? (
            <TimestampCell value={value} />
          ) : (
            <Tables.EmptyCell label="从未" />
          )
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
}

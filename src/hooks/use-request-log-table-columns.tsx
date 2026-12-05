import { useMemo } from "react"

import { Badge } from "@/components/ui/badge"

import { type RequestLog } from "@/types/request-logs"

import { createTableColumnHelper } from "@/lib/tables"
import { httpMethodBadgeVariant, httpStatusBadgeVariant } from "@/lib/http"

import * as Tables from "@/components/tables"
import { TimestampCell } from "@/components/timestamp"

const column = createTableColumnHelper<RequestLog>()

export function useRequestLogTableColumns() {
  const columns = useMemo(
    () => [
      column.attr("created", {
        sortingFn: "datetime",
        header: "时间",
        cell: (info) => <TimestampCell value={info.getValue()} display="raw" />,
      }),
      column.attr("ip", {
        sortingFn: "alphanumeric",
        header: "IP",
        cell: (info) => {
          const ip = info.getValue()

          if (!ip) return <Tables.EmptyCell />

          return (
            <span className="font-mono text-xs text-content-normal">{ip}</span>
          )
        },
      }),
      column.attr("status", {
        sortingFn: "alphanumeric",
        header: "状态",
        cell: (info) => {
          const status = info.getValue()

          if (!status) return <Tables.EmptyCell label="无" />

          return (
            <Badge
              variant={httpStatusBadgeVariant(status)}
              className="font-mono"
            >
              {status}
            </Badge>
          )
        },
      }),
      column.attr("method", {
        sortingFn: "alphanumeric",
        header: "方法",
        cell: (info) => {
          const method = info.getValue()

          if (!method) return <Tables.EmptyCell />

          return (
            <Badge
              variant={httpMethodBadgeVariant(method)}
              className="font-mono"
            >
              {method}
            </Badge>
          )
        },
      }),
      column.rel("requestor", {
        sortingFn: "alphanumeric",
        header: "请求方",
        cell: (info) => (
          <Tables.PolymorphicBearerCell linkage={info.getValue()?.data} />
        ),
      }),
      column.attr("url", {
        sortingFn: "alphanumeric",
        header: "URL",
        cell: (info) => {
          const url = info.getValue()

          if (!url) return <Tables.EmptyCell />

          return (
            <span className="font-mono text-xs text-content-normal">{url}</span>
          )
        },
      }),
    ],
    [],
  )

  return columns
}

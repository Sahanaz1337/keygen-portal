import { useCallback } from "react"
import { useNavigate } from "@tanstack/react-router"

import { ScrollArea } from "@/components/ui/scroll-area"

import { cursorFromLink, useCursorSearch } from "@/hooks/use-cursors"
import { useEdition } from "@/hooks/use-edition"
import { useFilterSearch } from "@/hooks/use-filter-search"
import { useEventLogTableColumns } from "@/hooks/use-event-log-table-columns"

import { type EventLog } from "@/types/event-logs"

import { useListEventLogs, type EventLogFilters } from "@/queries/event-logs"

import * as keygen from "@/keygen"
import * as EventLogs from "@/components/event-logs"
import DataTable from "@/components/data-table"
import PageFooter from "@/components/page-footer"
import PageHeader from "@/components/page-header"
import Pagination from "@/components/pagination"

export default function EventLogList() {
  const pagination = useCursorSearch()
  const { page, pageSize, cursor, goToPage } = pagination
  const navigate = useNavigate()
  const { isEE } = useEdition()

  const [filters, setFilters] = useFilterSearch<EventLogFilters>()

  const columns = useEventLogTableColumns()

  const {
    data: eventLogs,
    links,
    isLoading,
    isFetching,
  } = useListEventLogs(
    {
      cursor,
      pageSize,
      filters,
    },
    { enabled: isEE },
  )

  const nextCursor = cursorFromLink(links?.next)
  const loading = isLoading || isFetching

  const handlePageChange = useCallback(
    (nextPage: number) => {
      goToPage(nextPage, nextCursor)
    },
    [goToPage, nextCursor],
  )

  const eventLogList = (
    <ScrollArea className="h-full overflow-auto">
      <DataTable<EventLog>
        data={eventLogs}
        pagination={pagination}
        columns={columns}
        isLoading={loading}
        onRowClick={(eventLog) =>
          navigate({
            to: "/$accountId/app/event-logs/$id",
            params: { accountId: keygen.config.id, id: eventLog.id },
          })
        }
      />
    </ScrollArea>
  )

  const content = (
    <>
      <div className="min-w-0 overflow-hidden border-b border-accent px-2 pt-2 pb-2.5 md:px-4">
        <EventLogs.FilterBar filters={filters} onChange={setFilters} />
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">{eventLogList}</div>

      <PageFooter>
        <Pagination
          page={page}
          hasNext={!!nextCursor}
          onPageChange={handlePageChange}
          isLoading={loading}
        />
      </PageFooter>
    </>
  )

  return (
    <section className="flex h-screen flex-col">
      <PageHeader title="事件日志" />

      {content}
    </section>
  )
}

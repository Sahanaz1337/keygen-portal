import * as keygen from "@/keygen"
import { useState } from "react"
import { useParams, notFound } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
} from "@/components/ui/sidebar"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbPage,
  BreadcrumbLink,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

import {
  Copy,
  Logs,
  Menu,
  GitFork,
  SquarePen,
  SquarePlus,
  CircleCheck,
  CircleX,
  RotateCcw,
  EllipsisVertical,
} from "lucide-react"

import {
  ProcessAttributeDescriptions,
  ProcessStatus,
  ProcessStatusLabels,
  ProcessStatusVariants,
  ProcessStatusDescriptions,
} from "@/types/processes"

import { useGetProcess, useRemoveProcess } from "@/queries/processes"

import { useMobile } from "@/hooks/use-mobile"
import { useSidebarTab } from "@/hooks/use-sidebar-tab"
import { useBackNavigate } from "@/hooks/use-back-navigate"
import { useBreadcrumbBackNavigate } from "@/hooks/use-breadcrumb-back-navigate"

import { toast } from "@/lib/toast"
import { copyToClipboard } from "@/lib/clipboard"

import * as Processes from "@/components/processes"
import * as Property from "@/components/property"
import * as Attribute from "@/components/attribute"
import * as EventLogs from "@/components/event-logs"
import Can from "@/components/can"
import Metadata from "@/components/metadata"
import PageHeader from "@/components/page-header"
import TabsSwitch from "@/components/tabs-switch"
import BackButton from "@/components/back-button"
import ResourceLink from "@/components/resource-link"
import ConfirmationModal from "@/components/confirmation-modal"
import TooltipBadge from "@/components/tooltip-badge"
import CollapsibleMenu from "@/components/collapsible-menu"
import CollapsibleCard from "@/components/collapsible-card"
import DocumentTitle from "@/components/document-title"

const ProcessStatusIcons: Record<ProcessStatus, React.ReactNode> = {
  [ProcessStatus.Alive]: <CircleCheck className="size-3" />,
  [ProcessStatus.Dead]: <CircleX className="size-3" />,
  [ProcessStatus.Resurrected]: <RotateCcw className="size-3" />,
}

export default function ProcessDetails() {
  const { id } = useParams({
    from: "/$accountId/app/processes/$id",
  })
  const {
    data: process,
    isLoading: processLoading,
    isFetching: processFetching,
    isError: processError,
  } = useGetProcess(id)
  const removeProcess = useRemoveProcess(id)

  const back = useBackNavigate()
  const breadcrumbBack = useBreadcrumbBackNavigate()

  const isMobile = useMobile()
  const [tab, setTab] = useSidebarTab()
  const [open, setOpen] = useState({
    edit: false,
    delete: false,
    attributes: false,
  })

  if (processError && !processFetching) {
    notFound({ throw: true })
  }

  const toggleOpen = (key: keyof typeof open, value: boolean) => {
    setOpen((prev) => ({ ...prev, [key]: value }))
  }

  const handleDeleteProcess = async () => {
    try {
      await removeProcess.mutateAsync()
      toast({ message: "进程已删除", variant: "success" })
      await back()
    } catch {
      toast({ message: "删除进程失败", variant: "error" })
    }
  }

  return (
    <section className="flex h-screen w-full">
      <DocumentTitle title={`进程 ${id}`} />
      <div className="flex min-w-0 flex-1 flex-col">
        <PageHeader>
          <Breadcrumb className="flex-1">
            <BreadcrumbList className="text-base">
              <BreadcrumbItem>
                <BreadcrumbLink
                  className="cursor-pointer"
                  onClick={() => breadcrumbBack()}
                >
                  进程
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {process ? (
                  <BreadcrumbPage className="w-40 truncate md:w-auto">
                    {process?.attributes.pid}
                  </BreadcrumbPage>
                ) : (
                  <Skeleton className="h-6 w-32" />
                )}
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          {isMobile ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  disabled={processLoading}
                  className="text-content-muted"
                >
                  <EllipsisVertical className="size-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="mr-4 p-0">
                <Can permission="process.update">
                  <DropdownMenuItem
                    onClick={(e) => {
                      toggleOpen("edit", true)
                      e.currentTarget.blur()
                    }}
                    className="pb-2 text-base"
                  >
                    编辑
                  </DropdownMenuItem>
                  <Separator />
                </Can>
                <Can permission="process.delete">
                  <DropdownMenuItem
                    onClick={(e) => {
                      toggleOpen("delete", true)
                      e.currentTarget.blur()
                    }}
                    className="pb-2 text-base"
                  >
                    删除
                  </DropdownMenuItem>
                </Can>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center space-x-2">
              <Can permission="process.update">
                <Button
                  variant="outline"
                  disabled={processLoading}
                  onClick={() => toggleOpen("edit", true)}
                >
                  编辑
                </Button>
              </Can>
              <Can permission="process.delete">
                <Button
                  variant="outline"
                  disabled={processLoading}
                  onClick={() => toggleOpen("delete", true)}
                >
                  删除
                </Button>
              </Can>
            </div>
          )}
        </PageHeader>

        {process ? (
          <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
            <div className="px-4 py-6 md:px-10 md:py-8">
              <BackButton className="mb-8" />

              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <h1 className="font-owners-wide text-2xl font-medium">
                  {process?.attributes.pid}
                </h1>
                <Button
                  variant="clipboard"
                  size="clipboard"
                  onClick={() => copyToClipboard(process.id)}
                  className="w-fit pb-0.5"
                >
                  {process.id}
                  <Copy className="size-4 pt-0.5 md:size-3" />
                </Button>
              </div>

              <div className="mt-6 space-y-6 md:mt-8">
                <CollapsibleCard title="属性">
                  <div className="flex flex-col space-y-4 md:flex-row md:space-y-0">
                    <div className="flex-1 space-y-4">
                      <Attribute.Field
                        label="进程 ID"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="string"
                            value={process.attributes.pid}
                            tooltip={ProcessAttributeDescriptions.pid}
                          />
                        }
                      />
                    </div>

                    <div className="mx-4 hidden md:block">
                      <Separator orientation="vertical" dashed={true} />
                    </div>

                    <div className="flex-1 space-y-4">
                      <Attribute.Field
                        label="状态"
                        variant="none"
                        value={
                          <TooltipBadge
                            icon={ProcessStatusIcons[process.attributes.status]}
                            value={
                              ProcessStatusLabels[process.attributes.status]
                            }
                            variant={
                              ProcessStatusVariants[process.attributes.status]
                            }
                            tooltip={
                              ProcessStatusDescriptions[
                                process.attributes.status
                              ]
                            }
                            className="px-1 text-xs"
                          />
                        }
                      />
                    </div>
                  </div>
                </CollapsibleCard>

                <CollapsibleCard title="心跳">
                  <div className="flex flex-col space-y-4 md:flex-row md:space-y-0">
                    <div className="flex-1 space-y-4">
                      <Attribute.Field
                        label="最近心跳"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="date"
                            value={process.attributes.lastHeartbeat}
                            tooltip={ProcessAttributeDescriptions.lastHeartbeat}
                          />
                        }
                      />
                      <Attribute.Field
                        label="下次心跳"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="date"
                            value={process.attributes.nextHeartbeat}
                            tooltip={ProcessAttributeDescriptions.nextHeartbeat}
                          />
                        }
                      />
                    </div>

                    <div className="mx-4 hidden md:block">
                      <Separator orientation="vertical" dashed={true} />
                    </div>

                    <div className="flex-1 space-y-4">
                      <Attribute.Field
                        label="间隔"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="duration"
                            value={process.attributes.interval}
                            tooltip={ProcessAttributeDescriptions.interval}
                          />
                        }
                      />
                    </div>
                  </div>
                </CollapsibleCard>

                <CollapsibleCard title="关联信息">
                  <div className="grid gap-4">
                    <Attribute.Field
                      variant="text"
                      label="环境"
                      value={
                        <ResourceLink
                          linkage={process.relationships.environment?.data}
                          emptyLabel="全局"
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="设备"
                      value={
                        <ResourceLink
                          linkage={process.relationships.machine?.data}
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="卡密"
                      value={
                        <ResourceLink
                          linkage={process.relationships.license?.data}
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="产品"
                      value={
                        <ResourceLink
                          linkage={process.relationships.product?.data}
                        />
                      }
                    />
                  </div>
                </CollapsibleCard>

                <CollapsibleCard title="元数据" contentClass="p-0">
                  <Metadata resource={process} />
                </CollapsibleCard>

                {isMobile && (
                  <CollapsibleCard title="其他属性" contentClass="space-y-2">
                    {process ? (
                      <CollapsibleMenu title="基本信息" className="space-y-2">
                        <Attribute.Field
                          label="创建时间"
                          variant="none"
                          value={
                            <Attribute.Value
                              type="date"
                              dateStyle="absolute"
                              value={process.attributes.created}
                            />
                          }
                        />
                        <Attribute.Field
                          label="更新时间"
                          variant="none"
                          value={
                            <Attribute.Value
                              type="date"
                              dateStyle="absolute"
                              value={process.attributes.updated}
                            />
                          }
                        />
                      </CollapsibleMenu>
                    ) : (
                      <div className="flex flex-col space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-4 w-1/3" />
                      </div>
                    )}
                  </CollapsibleCard>
                )}

                {isMobile && !keygen.config.isCE && (
                  <CollapsibleCard title="事件">
                    <EventLogs.Feed
                      compact
                      filters={{ resource: { type: "process", id } }}
                    />
                  </CollapsibleCard>
                )}

                {isMobile && (
                  <Button
                    variant="outline"
                    onClick={() => toggleOpen("attributes", true)}
                    className="w-full text-content-muted"
                  >
                    <Logs className="mt-0.5 size-4 text-content-normal" />
                    查看全部属性
                  </Button>
                )}
              </div>
            </div>
          </ScrollArea>
        ) : (
          <div className="space-y-4 p-4 md:px-10 md:py-8">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-6 w-32" />
            <div className="mb-8 flex items-center gap-4">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-8 w-32" />
            </div>

            <div className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
        )}
      </div>

      {!isMobile && (
        <Tabs value={tab} onValueChange={setTab}>
          <Sidebar className="w-64 shrink-0" side="right">
            <SidebarHeader className="min-h-[70px] justify-end p-0">
              <TabsSwitch
                options={[
                  { value: "overview", label: "概览", icon: Menu },
                  ...(!keygen.config.isCE
                    ? [{ value: "events", label: "事件", icon: GitFork }]
                    : []),
                ]}
              />
            </SidebarHeader>
            <SidebarContent>
              <TabsContent value="overview">
                {process ? (
                  <>
                    <Property.Section title="基本信息" className="p-4">
                      <Property.Field
                        icon={SquarePlus}
                        label="创建时间"
                        type="date"
                        value={process.attributes.created}
                      />
                      <Property.Field
                        icon={SquarePen}
                        label="更新时间"
                        type="date"
                        value={process.attributes.updated}
                      />
                    </Property.Section>

                    <Separator />
                  </>
                ) : (
                  <div className="flex flex-col space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-4 w-1/3" />
                  </div>
                )}
              </TabsContent>

              {!keygen.config.isCE && (
                <TabsContent
                  value="events"
                  className="flex min-h-0 flex-1 flex-col p-0"
                >
                  <EventLogs.Feed
                    compact
                    filters={{ resource: { type: "process", id } }}
                  />
                </TabsContent>
              )}
            </SidebarContent>
            <SidebarFooter className="p-4">
              <Button
                variant="outline"
                onClick={() => toggleOpen("attributes", true)}
                className="w-full text-content-muted"
              >
                <Logs className="mt-0.5 size-4 text-content-normal" />
                查看全部属性
              </Button>
            </SidebarFooter>
          </Sidebar>
        </Tabs>
      )}

      <Processes.Form.Edit
        open={open.edit}
        onOpenChange={(value) => toggleOpen("edit", value)}
      />

      <ConfirmationModal
        title={`删除 ${process?.attributes.pid}`}
        description="确定删除此进程吗？此操作无法撤销。"
        open={open.delete}
        disabled={processLoading}
        onClose={() => toggleOpen("delete", false)}
        onConfirm={handleDeleteProcess}
        label="删除"
        variant="destructive"
        confirmText="delete process"
      />

      {process && (
        <Processes.Dialog.Advanced
          id={process.id}
          open={open.attributes}
          onOpenChange={() => toggleOpen("attributes", false)}
        />
      )}
    </section>
  )
}

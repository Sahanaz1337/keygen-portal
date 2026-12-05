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
  EllipsisVertical,
} from "lucide-react"

import { MachineAttributeDescriptions } from "@/types/machines"

import {
  useGetMachine,
  useRemoveMachine,
  useResetMachineHeartbeat,
} from "@/queries/machines"

import { useMobile } from "@/hooks/use-mobile"
import { useSidebarTab } from "@/hooks/use-sidebar-tab"
import { useBackNavigate } from "@/hooks/use-back-navigate"
import { useBreadcrumbBackNavigate } from "@/hooks/use-breadcrumb-back-navigate"

import { toast } from "@/lib/toast"
import { truncateId } from "@/lib/truncate"
import { formatTtlLabel } from "@/lib/licenses"
import { copyToClipboard } from "@/lib/clipboard"
import { getHeartbeatStatusVariant } from "@/lib/machines"

import * as keygen from "@/keygen"
import * as Machines from "@/components/machines"
import * as Property from "@/components/property"
import * as Attribute from "@/components/attribute"
import * as EventLogs from "@/components/event-logs"
import Can from "@/components/can"
import Metadata from "@/components/metadata"
import PageHeader from "@/components/page-header"
import TabsSwitch from "@/components/tabs-switch"
import BackButton from "@/components/back-button"
import GoToButton from "@/components/go-to-button"
import ResourceLink from "@/components/resource-link"
import ConfirmationModal from "@/components/confirmation-modal"
import CollapsibleMenu from "@/components/collapsible-menu"
import CollapsibleCard from "@/components/collapsible-card"
import DocumentTitle from "@/components/document-title"

export default function MachineDetails() {
  const { id } = useParams({ from: "/$accountId/app/machines/$id" })
  const {
    data: machine,
    isLoading: machineLoading,
    isFetching: machineFetching,
    isError: machineError,
  } = useGetMachine(id)
  const removeMachine = useRemoveMachine(id)
  const resetHeartbeat = useResetMachineHeartbeat(id)

  const back = useBackNavigate()
  const breadcrumbBack = useBreadcrumbBackNavigate()

  const isMobile = useMobile()
  const [tab, setTab] = useSidebarTab()
  const [open, setOpen] = useState({
    edit: false,
    delete: false,
    checkOut: false,
    attributes: false,
    resetHeartbeat: false,
  })

  if (machineError && !machineFetching) {
    notFound({ throw: true })
  }

  const toggleOpen = (key: keyof typeof open, value: boolean) => {
    setOpen((prev) => ({ ...prev, [key]: value }))
  }

  const handleResetHeartbeat = async () => {
    try {
      await resetHeartbeat.mutateAsync()
      toast({ message: "设备心跳已重置", variant: "success" })
      toggleOpen("resetHeartbeat", false)
    } catch {
      toast({ message: "重置设备心跳失败", variant: "error" })
    }
  }

  const handleDeleteMachine = async () => {
    try {
      await removeMachine.mutateAsync()
      toast({ message: "设备已停用", variant: "success" })
      await back()
    } catch {
      toast({ message: "设备停用失败", variant: "error" })
    }
  }

  return (
    <section className="flex h-screen w-full">
      <DocumentTitle
        title={`设备 ${machine?.attributes.name || truncateId(id)}`}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <PageHeader>
          <Breadcrumb className="flex-1">
            <BreadcrumbList className="text-base">
              <BreadcrumbItem>
                <BreadcrumbLink
                  className="cursor-pointer"
                  onClick={() => breadcrumbBack()}
                >
                  设备
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {machine ? (
                  <BreadcrumbPage className="w-40 truncate md:w-auto">
                    {machine.attributes.name || truncateId(id)}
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
                  disabled={machineLoading}
                  className="text-content-muted"
                >
                  <EllipsisVertical className="size-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="mr-4 p-0">
                {machine?.attributes.requireHeartbeat && (
                  <Can permission="machine.heartbeat.reset">
                    <DropdownMenuItem
                      onClick={(e) => {
                        toggleOpen("resetHeartbeat", true)
                        e.currentTarget.blur()
                      }}
                      className="pb-2 text-base"
                    >
                      重置心跳
                    </DropdownMenuItem>
                    <Separator />
                  </Can>
                )}
                <Can permission="machine.check-out">
                  <DropdownMenuItem
                    onClick={(e) => {
                      toggleOpen("checkOut", true)
                      e.currentTarget.blur()
                    }}
                    className="pb-2 text-base"
                  >
                    签出
                  </DropdownMenuItem>
                  <Separator />
                </Can>
                <Can permission="machine.update">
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
                <Can permission="machine.delete">
                  <DropdownMenuItem
                    onClick={(e) => {
                      toggleOpen("delete", true)
                      e.currentTarget.blur()
                    }}
                    className="pb-2 text-base"
                  >
                    停用
                  </DropdownMenuItem>
                </Can>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center space-x-2">
              {machine?.attributes.requireHeartbeat && (
                <Can permission="machine.heartbeat.reset">
                  <Button
                    variant="outline"
                    disabled={machineLoading}
                    onClick={() => toggleOpen("resetHeartbeat", true)}
                  >
                    重置心跳
                  </Button>
                </Can>
              )}
              <Can permission="machine.check-out">
                <Button
                  variant="outline"
                  disabled={machineLoading}
                  onClick={() => toggleOpen("checkOut", true)}
                >
                  签出
                </Button>
              </Can>
              <Can permission="machine.update">
                <Button
                  variant="outline"
                  disabled={machineLoading}
                  onClick={() => toggleOpen("edit", true)}
                >
                  编辑
                </Button>
              </Can>
              <Can permission="machine.delete">
                <Button
                  variant="outline"
                  disabled={machineLoading}
                  onClick={() => toggleOpen("delete", true)}
                >
                  停用
                </Button>
              </Can>
            </div>
          )}
        </PageHeader>

        {machine ? (
          <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
            <div className="px-4 py-6 md:px-10 md:py-8">
              <BackButton className="mb-8" />

              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <h1 className="font-owners-wide text-2xl font-medium">
                  {machine.attributes.name || (
                    <span className="flex items-center text-lg font-normal text-content-disabled">
                      {"（未命名）"}
                    </span>
                  )}
                </h1>
                <Button
                  variant="clipboard"
                  size="clipboard"
                  onClick={() => copyToClipboard(machine.id)}
                  className="w-fit pb-0.5"
                >
                  {machine.id}
                  <Copy className="size-4 pt-0.5 md:size-3" />
                </Button>
              </div>

              <div className="mt-6 space-y-6 md:mt-8">
                <CollapsibleCard title="属性">
                  <div className="flex flex-col space-y-4 md:flex-row md:space-y-0">
                    <div className="flex-1 space-y-4">
                      <Attribute.Field
                        label="设备指纹"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="string"
                            value={machine.attributes.fingerprint}
                            tooltip={MachineAttributeDescriptions.fingerprint}
                          />
                        }
                      />
                      <Attribute.Field
                        label="主机名"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="string"
                            value={machine.attributes.hostname}
                            tooltip={MachineAttributeDescriptions.hostname}
                          />
                        }
                      />
                      <Attribute.Field
                        label="IP 地址"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="string"
                            value={machine.attributes.ip}
                            tooltip={MachineAttributeDescriptions.ip}
                          />
                        }
                      />
                    </div>

                    <div className="mx-4 hidden md:block">
                      <Separator orientation="vertical" dashed={true} />
                    </div>

                    <div className="flex-1 space-y-4">
                      <Attribute.Field
                        label="平台"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="string"
                            value={machine.attributes.platform}
                            tooltip={MachineAttributeDescriptions.platform}
                          />
                        }
                      />
                      <Attribute.Field
                        label="CPU 核心数"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="number"
                            value={machine.attributes.cores}
                            tooltip={MachineAttributeDescriptions.cores}
                          />
                        }
                      />
                      <Attribute.Field
                        label="内存"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="bytes"
                            value={machine.attributes.memory ?? null}
                            tooltip={MachineAttributeDescriptions.memory}
                          />
                        }
                      />
                      <Attribute.Field
                        label="磁盘"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="bytes"
                            value={machine.attributes.disk ?? null}
                            tooltip={MachineAttributeDescriptions.disk}
                          />
                        }
                      />
                    </div>
                  </div>
                </CollapsibleCard>

                <CollapsibleCard title="心跳监控">
                  <div className="flex flex-col space-y-4 md:flex-row md:space-y-0">
                    <div className="flex-1 space-y-4">
                      <Attribute.Field
                        label="要求心跳"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="boolean"
                            value={machine.attributes.requireHeartbeat}
                            tooltip={
                              MachineAttributeDescriptions.requireHeartbeat
                            }
                          />
                        }
                      />
                      <Attribute.Field
                        label="心跳状态"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="enum"
                            value={machine.attributes.heartbeatStatus}
                            tooltip={
                              MachineAttributeDescriptions.heartbeatStatus
                            }
                            forceDisabled={
                              getHeartbeatStatusVariant(
                                machine.attributes.heartbeatStatus,
                              ) === "disabled"
                            }
                          />
                        }
                      />
                      <Attribute.Field
                        label="心跳间隔"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="duration"
                            value={machine.attributes.heartbeatDuration}
                            tooltip={
                              MachineAttributeDescriptions.heartbeatDuration
                            }
                          />
                        }
                      />
                    </div>

                    <div className="mx-4 hidden md:block">
                      <Separator orientation="vertical" dashed={true} />
                    </div>

                    <div className="flex-1 space-y-4">
                      <Attribute.Field
                        label="最近心跳"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="date"
                            value={machine.attributes.lastHeartbeat}
                            tooltip={MachineAttributeDescriptions.lastHeartbeat}
                          />
                        }
                      />
                      <Attribute.Field
                        label="下次心跳"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="date"
                            value={machine.attributes.nextHeartbeat}
                            tooltip={MachineAttributeDescriptions.nextHeartbeat}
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
                          linkage={machine.relationships.environment?.data}
                          emptyLabel="全局"
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="卡密"
                      value={
                        <ResourceLink
                          linkage={machine.relationships.license?.data}
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="产品"
                      value={
                        <ResourceLink
                          linkage={machine.relationships.product?.data}
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="所有者"
                      value={
                        <ResourceLink
                          linkage={machine.relationships.owner?.data}
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="分组"
                      value={
                        <ResourceLink
                          linkage={machine.relationships.group?.data}
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="组件"
                      value={
                        <GoToButton
                          path="/$accountId/app/components"
                          params={{ accountId: keygen.config.id }}
                          search={{ machine: id }}
                          label="查看全部"
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="进程"
                      value={
                        <GoToButton
                          path="/$accountId/app/processes"
                          params={{ accountId: keygen.config.id }}
                          search={{ machine: id }}
                          label="查看全部"
                        />
                      }
                    />
                  </div>
                </CollapsibleCard>

                <CollapsibleCard title="元数据" contentClass="p-0">
                  <Metadata resource={machine} />
                </CollapsibleCard>

                {isMobile && (
                  <CollapsibleCard title="其他属性" contentClass="space-y-2">
                    {machine ? (
                      <CollapsibleMenu title="基本信息" className="space-y-2">
                        <Attribute.Field
                          label="创建时间"
                          variant="none"
                          value={
                            <Attribute.Value
                              type="date"
                              dateStyle="absolute"
                              value={machine.attributes.created}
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
                              value={machine.attributes.updated}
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
                      filters={{ resource: { type: "machine", id } }}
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
                {machine ? (
                  <>
                    <Property.Section title="基本信息" className="p-4">
                      <Property.Field
                        icon={SquarePlus}
                        label="创建时间"
                        type="date"
                        value={machine.attributes.created}
                      />
                      <Property.Field
                        icon={SquarePen}
                        label="更新时间"
                        type="date"
                        value={machine.attributes.updated}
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
                    filters={{ resource: { type: "machine", id } }}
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

      <Machines.Form.Edit
        open={open.edit}
        onOpenChange={(value) => toggleOpen("edit", value)}
      />

      <Machines.Form.CheckOut
        open={open.checkOut}
        onOpenChange={(value) => toggleOpen("checkOut", value)}
      />

      <ConfirmationModal
        title={`重置心跳 ${machine?.attributes.name || truncateId(id)}`}
        description={
          machine?.attributes.requireHeartbeat
            ? `Are you sure you want to reset the heartbeat monitor for this machine? Because the policy requires a heartbeat, this will cause the machine to be deactivated automatically after ${formatTtlLabel(machine.attributes.heartbeatDuration)} unless the machine begins sending a heartbeat again.`
            : "确定重置并停止此设备的心跳监控吗？设备保持激活。"
        }
        open={open.resetHeartbeat}
        disabled={resetHeartbeat.isPending}
        onClose={() => toggleOpen("resetHeartbeat", false)}
        onConfirm={handleResetHeartbeat}
        label="重置心跳"
        variant="default"
      />

      <ConfirmationModal
        title={`停用 ${machine?.attributes.name || truncateId(id)}`}
        description="确定停用这台设备吗？此操作无法撤销。"
        open={open.delete}
        disabled={machineLoading}
        onClose={() => toggleOpen("delete", false)}
        onConfirm={handleDeleteMachine}
        label="停用"
        variant="destructive"
        confirmText={machine?.attributes.name || "delete machine"}
      />

      {machine && (
        <Machines.Dialog.Advanced
          id={machine.id}
          open={open.attributes}
          onOpenChange={() => toggleOpen("attributes", false)}
        />
      )}
    </section>
  )
}

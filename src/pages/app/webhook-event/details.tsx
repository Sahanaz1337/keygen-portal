import { useState } from "react"
import { useParams, notFound } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbPage,
  BreadcrumbLink,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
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
  Copy,
  Logs,
  Menu,
  SquarePen,
  SquarePlus,
  EllipsisVertical,
} from "lucide-react"

import {
  useGetWebhookEvent,
  useRemoveWebhookEvent,
  useRetryWebhookEvent,
} from "@/queries/webhook-events"

import { useMobile } from "@/hooks/use-mobile"
import { useBackNavigate } from "@/hooks/use-back-navigate"
import { useBreadcrumbBackNavigate } from "@/hooks/use-breadcrumb-back-navigate"
import { useResourceNavigate } from "@/hooks/use-resource-navigate"

import { toast } from "@/lib/toast"
import { copyToClipboard } from "@/lib/clipboard"
import { httpStatusBadgeVariant } from "@/lib/http"
import { formatWebhookEventPayload } from "@/lib/webhook-events"

import { HTTPStatusCodeDescriptions, type HTTPStatusCode } from "@/types/http"

import {
  WebhookEventStatusLabels,
  WebhookEventStatusVariants,
  WebhookEventStatusDescriptions,
  WebhookEventAttributeDescriptions,
} from "@/types/webhook-events"

import * as WebhookEvents from "@/components/webhook-events"
import * as Property from "@/components/property"
import * as Attribute from "@/components/attribute"
import Can from "@/components/can"
import Code from "@/components/code"
import PageHeader from "@/components/page-header"
import TabsSwitch from "@/components/tabs-switch"
import BackButton from "@/components/back-button"
import TooltipBadge from "@/components/tooltip-badge"
import ResourceLink from "@/components/resource-link"
import CollapsibleCard from "@/components/collapsible-card"
import CollapsibleMenu from "@/components/collapsible-menu"
import ConfirmationModal from "@/components/confirmation-modal"
import DocumentTitle from "@/components/document-title"

export default function WebhookEventDetails() {
  const { id } = useParams({ from: "/$accountId/app/webhook-events/$id" })
  const {
    data: webhookEvent,
    isLoading,
    isFetching,
    isError,
  } = useGetWebhookEvent(id)
  const removeWebhookEvent = useRemoveWebhookEvent(id)
  const retryWebhookEvent = useRetryWebhookEvent(id)

  const environment = webhookEvent?.relationships.environment?.data

  const back = useBackNavigate()
  const breadcrumbBack = useBreadcrumbBackNavigate()
  const navigateToResource = useResourceNavigate()
  const isMobile = useMobile()
  const [open, setOpen] = useState({ delete: false, attributes: false })

  if (isError && !isFetching) {
    notFound({ throw: true })
  }

  const toggleOpen = (key: keyof typeof open, value: boolean) => {
    setOpen((prev) => ({ ...prev, [key]: value }))
  }

  const handleDeleteWebhookEvent = () => {
    removeWebhookEvent.mutate(undefined, {
      onSuccess: async () => {
        toast({ message: "Webhook 事件已删除", variant: "success" })
        await back()
      },
    })
  }

  const handleRetryWebhookEvent = () => {
    retryWebhookEvent.mutate(undefined, {
      onSuccess: async (retriedWebhookEvent) => {
        toast({
          message: "Webhook 事件已加入重投队列",
          variant: "success",
        })
        await navigateToResource(retriedWebhookEvent)
      },
      onError: () => {
        toast({ message: "重试 Webhook 事件失败", variant: "error" })
      },
    })
  }

  return (
    <section className="flex h-screen w-full">
      <DocumentTitle title={`Webhook Event: ${id}`} />
      <div className="flex min-w-0 flex-1 flex-col">
        <PageHeader>
          <Breadcrumb className="flex-1">
            <BreadcrumbList className="text-base">
              <BreadcrumbItem>
                <BreadcrumbLink
                  className="cursor-pointer"
                  onClick={() => breadcrumbBack()}
                >
                  Webhook 事件
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {webhookEvent ? (
                  <BreadcrumbPage className="w-40 truncate md:w-auto md:max-w-md">
                    {webhookEvent.attributes.endpoint}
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
                  disabled={isLoading}
                  className="text-content-muted"
                >
                  <EllipsisVertical className="size-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="mr-4 p-0">
                <Can permission="webhook-event.retry">
                  <DropdownMenuItem
                    disabled={retryWebhookEvent.isPending}
                    onClick={(e) => {
                      handleRetryWebhookEvent()
                      e.currentTarget.blur()
                    }}
                    className="pb-2 text-base"
                  >
                    重试
                  </DropdownMenuItem>
                  <Separator />
                </Can>
                <Can permission="webhook-event.delete">
                  <DropdownMenuItem
                    onClick={(e) => {
                      toggleOpen("delete", true)
                      e.currentTarget.blur()
                    }}
                    className="pb-2 text-base text-destructive"
                  >
                    删除
                  </DropdownMenuItem>
                </Can>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center space-x-2">
              <Can permission="webhook-event.retry">
                <Button
                  variant="outline"
                  disabled={isLoading || retryWebhookEvent.isPending}
                  onClick={handleRetryWebhookEvent}
                >
                  重试
                </Button>
              </Can>
              <Can permission="webhook-event.delete">
                <Button
                  variant="outline"
                  disabled={isLoading}
                  onClick={() => toggleOpen("delete", true)}
                >
                  删除
                </Button>
              </Can>
            </div>
          )}
        </PageHeader>

        {webhookEvent ? (
          <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
            <div className="px-4 py-6 md:px-10 md:py-8">
              <BackButton className="mb-8" />

              <div className="mb-2 flex flex-wrap gap-2">
                <TooltipBadge
                  value={webhookEvent.attributes.event}
                  variant="secondary"
                  tooltip={WebhookEventAttributeDescriptions.event}
                  className="gap-0 px-1 font-mono text-xs hover:gap-1"
                />
                <TooltipBadge
                  value={
                    WebhookEventStatusLabels[webhookEvent.attributes.status]
                  }
                  variant={
                    WebhookEventStatusVariants[webhookEvent.attributes.status]
                  }
                  tooltip={
                    WebhookEventStatusDescriptions[
                      webhookEvent.attributes.status
                    ]
                  }
                  className="gap-0 px-1 text-xs hover:gap-1"
                />
                {webhookEvent.attributes.lastResponseCode != null && (
                  <TooltipBadge
                    value={webhookEvent.attributes.lastResponseCode}
                    variant={httpStatusBadgeVariant(
                      webhookEvent.attributes.lastResponseCode,
                    )}
                    tooltip={
                      HTTPStatusCodeDescriptions[
                        String(
                          webhookEvent.attributes.lastResponseCode,
                        ) as HTTPStatusCode
                      ] ?? WebhookEventAttributeDescriptions.lastResponseCode
                    }
                    className="gap-0 px-1 font-mono text-xs hover:gap-1"
                  />
                )}
              </div>

              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <h1 className="font-owners-wide text-2xl font-medium">
                  {webhookEvent.attributes.endpoint}
                </h1>
                <Button
                  variant="clipboard"
                  size="clipboard"
                  onClick={() => copyToClipboard(webhookEvent.id)}
                  className="w-fit"
                >
                  {webhookEvent.id}
                  <Copy className="size-4 pt-0.5 md:size-3" />
                </Button>
              </div>

              <div className="mt-6 space-y-6 md:mt-8">
                <CollapsibleCard title="属性">
                  <div className="md:grid md:grid-cols-2 md:gap-x-6 md:divide-x md:divide-dashed">
                    <div className="space-y-4 md:pr-3">
                      <Attribute.Field
                        label="API 版本"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="raw"
                            value={webhookEvent.attributes.apiVersion}
                            tooltip={
                              WebhookEventAttributeDescriptions.apiVersion
                            }
                          />
                        }
                      />
                      <Attribute.Field
                        label="最近状态码"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="number"
                            value={webhookEvent.attributes.lastResponseCode}
                            tooltip={
                              WebhookEventAttributeDescriptions.lastResponseCode
                            }
                            emptyLabel="无"
                          />
                        }
                      />
                    </div>
                    <div className="mt-4 space-y-4 md:mt-0 md:pl-3">
                      <Attribute.Field
                        label="最近响应正文"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="raw"
                            value={webhookEvent.attributes.lastResponseBody}
                            tooltip={
                              WebhookEventAttributeDescriptions.lastResponseBody
                            }
                            emptyLabel="无"
                            className="break-all"
                          />
                        }
                      />
                    </div>
                  </div>
                </CollapsibleCard>

                <CollapsibleCard title="请求载荷" contentClass="p-0">
                  <Code
                    value={formatWebhookEventPayload(
                      webhookEvent.attributes.payload,
                    )}
                  />
                </CollapsibleCard>

                <CollapsibleCard title="关联信息">
                  <div className="grid gap-4">
                    <Attribute.Field
                      variant="text"
                      label="环境"
                      value={
                        <ResourceLink linkage={environment} emptyLabel="全局" />
                      }
                    />
                  </div>
                </CollapsibleCard>

                {isMobile && (
                  <CollapsibleCard title="其他属性" contentClass="space-y-2">
                    <CollapsibleMenu title="基本信息" className="space-y-2">
                      <Attribute.Field
                        label="创建时间"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="date"
                            dateStyle="absolute"
                            value={webhookEvent.attributes.created}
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
                            value={webhookEvent.attributes.updated}
                          />
                        }
                      />
                    </CollapsibleMenu>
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
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-36 w-full" />
          </div>
        )}
      </div>

      {!isMobile && (
        <Tabs defaultValue="overview">
          <Sidebar className="w-64 shrink-0" side="right">
            <SidebarHeader className="min-h-[70px] justify-end p-0">
              <TabsSwitch
                options={[{ value: "overview", label: "概览", icon: Menu }]}
              />
            </SidebarHeader>
            <SidebarContent>
              <TabsContent value="overview">
                {webhookEvent ? (
                  <>
                    <Property.Section title="基本信息" className="p-4">
                      <Property.Field
                        icon={SquarePlus}
                        label="创建时间"
                        type="date"
                        value={webhookEvent.attributes.created}
                      />
                      <Property.Field
                        icon={SquarePen}
                        label="更新时间"
                        type="date"
                        value={webhookEvent.attributes.updated}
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

      {webhookEvent && (
        <ConfirmationModal
          title={`Delete ${webhookEvent.attributes.event}`}
          description="确定删除此Webhook 事件吗？此操作无法撤销。"
          open={open.delete}
          disabled={isLoading || removeWebhookEvent.isPending}
          onClose={() => toggleOpen("delete", false)}
          onConfirm={handleDeleteWebhookEvent}
          label="删除"
          variant="destructive"
        />
      )}

      {webhookEvent && (
        <WebhookEvents.Dialog.Advanced
          id={webhookEvent.id}
          open={open.attributes}
          onOpenChange={() => toggleOpen("attributes", false)}
        />
      )}
    </section>
  )
}

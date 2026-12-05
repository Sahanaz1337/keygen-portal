import { useState } from "react"
import { useParams, notFound } from "@tanstack/react-router"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent } from "@/components/ui/tabs"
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

import { useGetProduct } from "@/queries/products"
import {
  useGetWebhookEndpoint,
  useRemoveWebhookEndpoint,
} from "@/queries/webhook-endpoints"

import { useMobile } from "@/hooks/use-mobile"
import { useBackNavigate } from "@/hooks/use-back-navigate"
import { useBreadcrumbBackNavigate } from "@/hooks/use-breadcrumb-back-navigate"

import { toast } from "@/lib/toast"
import { truncator } from "@/lib/truncate"
import { copyToClipboard } from "@/lib/clipboard"

import { SigningAlgorithmLabels } from "@/types/files"
import { WebhookEndpointAttributeDescriptions } from "@/types/webhook-endpoints"

import * as keygen from "@/keygen"
import * as Property from "@/components/property"
import * as Attribute from "@/components/attribute"
import * as WebhookEndpoints from "@/components/webhook-endpoints"
import Can from "@/components/can"
import PageHeader from "@/components/page-header"
import TabsSwitch from "@/components/tabs-switch"
import BackButton from "@/components/back-button"
import GoToButton from "@/components/go-to-button"
import ResourceLink from "@/components/resource-link"
import CollapsibleCard from "@/components/collapsible-card"
import CollapsibleMenu from "@/components/collapsible-menu"
import ConfirmationModal from "@/components/confirmation-modal"
import DocumentTitle from "@/components/document-title"

export default function WebhookEndpointDetails() {
  const { id } = useParams({ from: "/$accountId/app/webhook-endpoints/$id" })
  const {
    data: webhookEndpoint,
    isLoading,
    isFetching,
    isError,
  } = useGetWebhookEndpoint(id)
  const removeWebhookEndpoint = useRemoveWebhookEndpoint(id)

  const productId = webhookEndpoint?.relationships.product?.data?.id || ""
  const {
    data: product,
    isLoading: productLoading,
    isFetching: productFetching,
    isError: productError,
  } = useGetProduct(productId)

  const environment = webhookEndpoint?.relationships.environment?.data

  const back = useBackNavigate()
  const breadcrumbBack = useBreadcrumbBackNavigate()
  const isMobile = useMobile()
  const truncateUrl = truncator("middle", { maxLength: isMobile ? 16 : 32 })
  const [open, setOpen] = useState({
    edit: false,
    delete: false,
    attributes: false,
  })

  if (isError && !isFetching) {
    notFound({ throw: true })
  }

  const toggleOpen = (key: keyof typeof open, value: boolean) => {
    setOpen((prev) => ({ ...prev, [key]: value }))
  }

  const handleDeleteWebhookEndpoint = () => {
    removeWebhookEndpoint.mutate(undefined, {
      onSuccess: async () => {
        toast({ message: "已删除Webhook 端点", variant: "success" })
        await back()
      },
    })
  }

  const subscriptions = webhookEndpoint?.attributes.subscriptions ?? []
  const isAllEvents = subscriptions.length === 1 && subscriptions[0] === "*"

  return (
    <section className="flex h-screen w-full">
      <DocumentTitle
        title={`Webhook Endpoint: ${webhookEndpoint?.attributes.url || id}`}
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
                  Webhook 端点
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {webhookEndpoint ? (
                  <BreadcrumbPage className="w-40 truncate md:w-auto md:max-w-md">
                    {webhookEndpoint.attributes.url}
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
                <Can permission="webhook-endpoint.update">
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
                <Can permission="webhook-endpoint.delete">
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
              <Can permission="webhook-endpoint.update">
                <Button
                  variant="outline"
                  disabled={isLoading}
                  onClick={() => toggleOpen("edit", true)}
                >
                  编辑
                </Button>
              </Can>
              <Can permission="webhook-endpoint.delete">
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

        {webhookEndpoint ? (
          <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
            <div className="px-4 py-6 md:px-10 md:py-8">
              <BackButton className="mb-8" />

              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <Button
                  variant="clipboard"
                  size="clipboard"
                  onClick={() => copyToClipboard(webhookEndpoint.id)}
                  className="w-fit"
                >
                  {webhookEndpoint.id}
                  <Copy className="size-4 pt-0.5 md:size-3" />
                </Button>
              </div>

              <div className="mt-6 space-y-6 md:mt-8">
                <CollapsibleCard title="属性">
                  <div className="md:grid md:grid-cols-2 md:gap-x-6 md:divide-x md:divide-dashed">
                    <div className="space-y-4 md:pr-3">
                      <Attribute.Field
                        label="URL"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="raw"
                            value={webhookEndpoint.attributes.url}
                            tooltip={WebhookEndpointAttributeDescriptions.url}
                            className="break-all"
                          />
                        }
                      />
                      <Attribute.Field
                        label="签名算法"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="raw"
                            value={
                              SigningAlgorithmLabels[
                                webhookEndpoint.attributes.signatureAlgorithm
                              ]
                            }
                            tooltip={
                              WebhookEndpointAttributeDescriptions.signatureAlgorithm
                            }
                          />
                        }
                      />
                    </div>
                    <div className="mt-4 space-y-4 md:mt-0 md:pl-3">
                      <Attribute.Field
                        label="API 版本"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="raw"
                            value={webhookEndpoint.attributes.apiVersion}
                            tooltip={
                              WebhookEndpointAttributeDescriptions.apiVersion
                            }
                          />
                        }
                      />
                    </div>
                  </div>

                  <CollapsibleMenu
                    title="订阅"
                    subtitle={
                      <Badge className="ml-2 min-h-5 min-w-5 text-sm text-content-muted">
                        {isAllEvents ? "*" : subscriptions.length}
                      </Badge>
                    }
                    titleClassName="text-sm text-content-normal"
                  >
                    {isAllEvents ? (
                      <Badge variant="secondary">已订阅全部事件</Badge>
                    ) : (
                      <div className="flex max-w-full flex-wrap gap-2">
                        {subscriptions.map((subscription) => (
                          <Badge key={subscription} variant="secondary">
                            {subscription}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </CollapsibleMenu>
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
                    <Attribute.Field
                      variant="text"
                      label="产品"
                      value={
                        productError ? (
                          <Badge variant="destructive">错误</Badge>
                        ) : productId && (productLoading || productFetching) ? (
                          <Skeleton className="h-5 w-32 rounded-sm" />
                        ) : product ? (
                          <GoToButton
                            path="/$accountId/app/products/$id"
                            params={{
                              accountId: keygen.config.id,
                              id: product.id,
                            }}
                            label={product.attributes.name}
                          />
                        ) : productId ? (
                          productId
                        ) : (
                          <span className="text-content-subdued">无</span>
                        )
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
                            value={webhookEndpoint.attributes.created}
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
                            value={webhookEndpoint.attributes.updated}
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
                {webhookEndpoint ? (
                  <>
                    <Property.Section title="基本信息" className="p-4">
                      <Property.Field
                        icon={SquarePlus}
                        label="创建时间"
                        type="date"
                        value={webhookEndpoint.attributes.created}
                      />
                      <Property.Field
                        icon={SquarePen}
                        label="更新时间"
                        type="date"
                        value={webhookEndpoint.attributes.updated}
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

      <WebhookEndpoints.Form.Edit
        open={open.edit}
        onOpenChange={(value) => toggleOpen("edit", value)}
      />

      {webhookEndpoint && (
        <ConfirmationModal
          title={`Delete ${truncateUrl(webhookEndpoint.attributes.url)}`}
          description="确定删除此Webhook 端点吗？此操作无法撤销。"
          open={open.delete}
          disabled={isLoading || removeWebhookEndpoint.isPending}
          onClose={() => toggleOpen("delete", false)}
          onConfirm={handleDeleteWebhookEndpoint}
          label="删除"
          variant="destructive"
          confirmText="delete webhook endpoint"
        />
      )}

      {webhookEndpoint && (
        <WebhookEndpoints.Dialog.Advanced
          id={webhookEndpoint.id}
          open={open.attributes}
          onOpenChange={() => toggleOpen("attributes", false)}
        />
      )}
    </section>
  )
}

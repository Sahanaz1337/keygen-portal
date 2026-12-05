import { useState, type ReactNode } from "react"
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
  Menu,
  Logs,
  Copy,
  Lock,
  Award,
  Unlock,
  GitFork,
  SquarePen,
  SquarePlus,
  EllipsisVertical,
} from "lucide-react"

import {
  DistributionStrategy,
  DistributionStrategyLabels,
  ProductAttributeDescriptions,
  DistributionStrategyDescriptions,
} from "@/types/products"

import { useMobile } from "@/hooks/use-mobile"
import { useSidebarTab } from "@/hooks/use-sidebar-tab"
import { useBackNavigate } from "@/hooks/use-back-navigate"
import { useBreadcrumbBackNavigate } from "@/hooks/use-breadcrumb-back-navigate"
import { useGetProduct, useRemoveProduct } from "@/queries/products"

import { toast } from "@/lib/toast"
import { copyToClipboard } from "@/lib/clipboard"

import * as keygen from "@/keygen"
import * as Products from "@/components/products"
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
import TooltipBadge from "@/components/tooltip-badge"
import CollapsibleCard from "@/components/collapsible-card"
import CollapsibleMenu from "@/components/collapsible-menu"
import ConfirmationModal from "@/components/confirmation-modal"
import DocumentTitle from "@/components/document-title"

const DistributionStrategyIcons: Record<DistributionStrategy, ReactNode> = {
  [DistributionStrategy.Licensed]: <Award className="size-3" />,
  [DistributionStrategy.Open]: <Unlock className="size-3" />,
  [DistributionStrategy.Closed]: <Lock className="size-3" />,
}

export default function ProductDetails() {
  const { id } = useParams({ from: "/$accountId/app/products/$id" })
  const { data: product, isLoading, isFetching, isError } = useGetProduct(id)
  const deleteProduct = useRemoveProduct(id)

  const back = useBackNavigate()
  const breadcrumbBack = useBreadcrumbBackNavigate()

  const isMobile = useMobile()
  const [tab, setTab] = useSidebarTab()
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

  const handleDeleteProduct = () => {
    deleteProduct.mutate(undefined, {
      onSuccess: async () => {
        toast({
          message: "已删除产品",
          variant: "success",
        })
        await back()
      },
    })
  }

  return (
    <section className="flex h-screen w-full">
      <DocumentTitle title={`产品 ${product?.attributes.name || id}`} />
      <div className="flex min-w-0 flex-1 flex-col">
        <PageHeader>
          <Breadcrumb className="flex-1">
            <BreadcrumbList className="text-base">
              <BreadcrumbItem>
                <BreadcrumbLink
                  className="cursor-pointer"
                  onClick={() => breadcrumbBack()}
                >
                  产品
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {product ? (
                  <BreadcrumbPage>{product.attributes.name}</BreadcrumbPage>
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
                <Can permission="product.update">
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
                <Can permission="product.delete">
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
              <Can permission="product.update">
                <Button
                  variant="outline"
                  disabled={isLoading}
                  onClick={() => toggleOpen("edit", true)}
                >
                  编辑
                </Button>
              </Can>
              <Can permission="product.delete">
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

        {product ? (
          <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
            <div className="px-4 py-6 md:px-10 md:py-8">
              <BackButton className="mb-8" />
              <div className="mb-2">
                <TooltipBadge
                  variant="secondary"
                  icon={
                    DistributionStrategyIcons[
                      product.attributes.distributionStrategy
                    ]
                  }
                  value={
                    DistributionStrategyLabels[
                      product.attributes.distributionStrategy
                    ]
                  }
                  tooltip={
                    DistributionStrategyDescriptions[
                      product.attributes.distributionStrategy
                    ]
                  }
                  className="px-1 text-xs"
                />
              </div>
              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <h1 className="font-owners-wide text-2xl font-medium">
                  {product.attributes.name}
                </h1>
                <Button
                  variant="clipboard"
                  size="clipboard"
                  onClick={() => copyToClipboard(product.id)}
                  className="w-fit pb-0.5"
                >
                  {product.id}
                  <Copy className="size-4 pt-0.5 md:size-3" />
                </Button>
              </div>

              <div className="mt-6 space-y-6 md:mt-8">
                <CollapsibleCard title="属性">
                  <div className="flex flex-col space-y-4 md:flex-row md:space-y-0">
                    <div className="flex-1 space-y-4">
                      <Attribute.Field
                        variant="none"
                        label="代码"
                        value={
                          <Attribute.Value
                            type="raw"
                            value={product.attributes.code}
                            tooltip={ProductAttributeDescriptions.code}
                          />
                        }
                      />
                      <Attribute.Field
                        variant="none"
                        label="URL"
                        value={
                          <Attribute.Value
                            type="raw"
                            value={product.attributes.url}
                            emptyLabel="未设置"
                            tooltip="产品网站或主页地址。"
                          />
                        }
                      />
                    </div>
                    <div className="mx-4 hidden md:block">
                      <Separator orientation="vertical" dashed={true} />
                    </div>
                    <div className="flex-1 space-y-4">
                      <Attribute.Field
                        variant="none"
                        label="发行策略"
                        value={
                          <Attribute.Value
                            type="enum"
                            value={product.attributes.distributionStrategy}
                            tooltip={
                              ProductAttributeDescriptions.distributionStrategy
                            }
                          />
                        }
                      />
                      <Attribute.Array
                        label="平台"
                        array={product.attributes.platforms || []}
                      />
                    </div>
                  </div>
                  {!keygen.config.isCE && (
                    <CollapsibleMenu title="权限" defaultOpen={false}>
                      {product.attributes.permissions != null &&
                      product.attributes.permissions.length > 0 ? (
                        <div className="flex max-w-full flex-wrap gap-2">
                          {product.attributes.permissions.map(
                            (permission, index) => (
                              <Badge
                                key={index}
                                className="text-sm text-content-muted"
                              >
                                {permission}
                              </Badge>
                            ),
                          )}
                        </div>
                      ) : (
                        <p className="text-sm text-content-muted">
                          暂无权限设置。
                        </p>
                      )}
                    </CollapsibleMenu>
                  )}
                </CollapsibleCard>

                <CollapsibleCard title="关联信息">
                  <div className="grid gap-4">
                    <Attribute.Field
                      variant="text"
                      label="环境"
                      value={
                        <ResourceLink
                          linkage={product.relationships.environment?.data}
                          emptyLabel="全局"
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="授权策略"
                      value={
                        <GoToButton
                          path="/$accountId/app/policies"
                          params={{ accountId: keygen.config.id }}
                          search={{ product: id }}
                          label="查看全部"
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="卡密"
                      value={
                        <GoToButton
                          path="/$accountId/app/licenses"
                          params={{ accountId: keygen.config.id }}
                          search={{ product: id }}
                          label="查看全部"
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="设备"
                      value={
                        <GoToButton
                          path="/$accountId/app/machines"
                          params={{ accountId: keygen.config.id }}
                          search={{ product: id }}
                          label="查看全部"
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="用户"
                      value={
                        <GoToButton
                          path="/$accountId/app/users"
                          params={{ accountId: keygen.config.id }}
                          search={{ product: id }}
                          label="查看全部"
                        />
                      }
                    />
                  </div>
                </CollapsibleCard>

                <CollapsibleCard title="元数据" contentClass="p-0">
                  <Metadata resource={product} />
                </CollapsibleCard>

                {isMobile && (
                  <CollapsibleCard title="基本信息" contentClass="space-y-2">
                    {product ? (
                      <>
                        <Property.Field
                          icon={SquarePlus}
                          label="创建时间"
                          type="date"
                          value={product.attributes.created}
                        />
                        <Property.Field
                          icon={SquarePen}
                          label="更新时间"
                          type="date"
                          value={product.attributes.updated}
                        />
                      </>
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
                      filters={{ resource: { type: "product", id } }}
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
              <TabsContent value="overview" className="space-y-4 p-4">
                {product ? (
                  <>
                    <Property.Section title="基本信息">
                      <Property.Field
                        icon={SquarePlus}
                        label="创建时间"
                        type="date"
                        value={product.attributes.created}
                      />
                      <Property.Field
                        icon={SquarePen}
                        label="更新时间"
                        type="date"
                        value={product.attributes.updated}
                      />
                    </Property.Section>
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
                    filters={{ resource: { type: "product", id } }}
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

      <Products.Form.Edit
        open={open.edit}
        onOpenChange={(value) => toggleOpen("edit", value)}
      />

      <ConfirmationModal
        title={`删除 ${product?.attributes.name}`}
        description="确定删除此产品吗？"
        open={open.delete}
        disabled={deleteProduct.isPending}
        onClose={() => toggleOpen("delete", false)}
        onConfirm={handleDeleteProduct}
        label="删除"
        variant="destructive"
        confirmText={product?.attributes.name || "delete product"}
      />

      {product && (
        <Products.Dialog.Advanced
          id={product.id}
          open={open.attributes}
          onOpenChange={() => toggleOpen("attributes", false)}
        />
      )}
    </section>
  )
}

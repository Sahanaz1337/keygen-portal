import { useState } from "react"
import { useParams, notFound } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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
  Box,
  Cpu,
  Hash,
  User,
  Logs,
  Copy,
  Menu,
  Clock,
  Users,
  Binary,
  Repeat,
  Hexagon,
  GitFork,
  Monitor,
  Activity,
  HardDrive,
  ClockFading,
  MemoryStick,
  SquarePen,
  SquarePlus,
  EllipsisVertical,
  Infinity as InfinityIcon,
} from "lucide-react"

import { useGetProduct } from "@/queries/products"
import {
  useGetPolicy,
  useRemovePolicy,
  useListPolicyEntitlements,
} from "@/queries/policies"

import { useMobile } from "@/hooks/use-mobile"
import { useSidebarTab } from "@/hooks/use-sidebar-tab"
import { useBackNavigate } from "@/hooks/use-back-navigate"
import { useBreadcrumbBackNavigate } from "@/hooks/use-breadcrumb-back-navigate"

import { toast } from "@/lib/toast"
import { copyToClipboard } from "@/lib/clipboard"
import { formatByteSize, formatRawByteSize } from "@/lib/bytes"

import {
  isTimed,
  isNodeLocked,
  isLeaseBased,
  getPolicyTemplates,
} from "@/lib/policies"
import {
  PolicyAttributeDescriptions,
  PolicyTemplateLabels,
  PolicyTemplateDescriptions,
  TimingTemplates,
  AccessTemplates,
  MeteredTemplates,
  type PolicyTemplate,
} from "@/types/policies"

import * as keygen from "@/keygen"
import * as Policies from "@/components/policies"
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
import TooltipBadge from "@/components/tooltip-badge"
import CollapsibleCard from "@/components/collapsible-card"
import CollapsibleMenu from "@/components/collapsible-menu"
import DocumentTitle from "@/components/document-title"

const PolicyTemplateIcons: Record<PolicyTemplate, React.ReactNode> = {
  [TimingTemplates.Perpetual]: <InfinityIcon className="size-3" />,
  [TimingTemplates.Timed]: <Clock className="size-3" />,
  [TimingTemplates.PerpetualFallback]: <ClockFading className="size-3" />,
  [AccessTemplates.NodeLocked]: <Hexagon className="size-3" />,
  [AccessTemplates.UserLocked]: <User className="size-3" />,
  [MeteredTemplates.ProcessBased]: <Cpu className="size-3" />,
  [MeteredTemplates.LeaseBased]: <Activity className="size-3" />,
  [MeteredTemplates.FeatureBased]: <Binary className="size-3" />,
  [MeteredTemplates.UsageBased]: <Hash className="size-3" />,
}

export default function PolicyDetails() {
  const { id } = useParams({ from: "/$accountId/app/policies/$id" })
  const {
    data: policy,
    isLoading: policyLoading,
    isFetching: policyFetching,
    isError: policyError,
  } = useGetPolicy(id)
  const deletePolicy = useRemovePolicy(id)

  const productId = policy?.relationships.product?.data?.id || ""
  const { data: product, isLoading: productLoading } = useGetProduct(productId)

  const {
    data: entitlements = [],
    isLoading: entitlementsLoading,
    isFetching: entitlementsFetching,
    isError: entitlementsError,
  } = useListPolicyEntitlements(id)

  const back = useBackNavigate()
  const breadcrumbBack = useBreadcrumbBackNavigate()

  const isMobile = useMobile()
  const [tab, setTab] = useSidebarTab()
  const [open, setOpen] = useState({
    edit: false,
    delete: false,
    duplicate: false,
    attributes: false,
    entitlements: false,
  })

  if (policyError && !policyFetching) {
    notFound({ throw: true })
  }

  const toggleOpen = (key: keyof typeof open, value: boolean) => {
    setOpen((prev) => ({ ...prev, [key]: value }))
  }

  const handleDeletePolicy = () => {
    deletePolicy.mutate(undefined, {
      onSuccess: async () => {
        toast({
          message: "已删除授权策略",
          variant: "success",
        })
        await back()
      },
    })
  }

  return (
    <section className="flex h-screen w-full">
      <DocumentTitle title={`授权策略 ${policy?.attributes.name || id}`} />
      <div className="flex min-w-0 flex-1 flex-col">
        <PageHeader>
          <Breadcrumb className="flex-1">
            <BreadcrumbList className="text-base">
              <BreadcrumbItem>
                <BreadcrumbLink
                  className="cursor-pointer"
                  onClick={() => breadcrumbBack()}
                >
                  授权策略
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {policy ? (
                  <BreadcrumbPage>{policy.attributes.name}</BreadcrumbPage>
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
                  disabled={policyLoading}
                  className="text-content-muted"
                >
                  <EllipsisVertical className="size-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="mr-4 p-0">
                <Can permission="policy.create">
                  <DropdownMenuItem
                    onClick={(e) => {
                      toggleOpen("duplicate", true)
                      e.currentTarget.blur()
                    }}
                    className="pb-2 text-base"
                  >
                    复制
                  </DropdownMenuItem>
                </Can>
                <Can permission="policy.update">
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
                <Can permission="policy.delete">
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
              <Can permission="policy.create">
                <Button
                  variant="outline"
                  disabled={policyLoading}
                  onClick={() => toggleOpen("duplicate", true)}
                >
                  复制
                </Button>
              </Can>
              <Can permission="policy.update">
                <Button
                  variant="outline"
                  disabled={policyLoading}
                  onClick={() => toggleOpen("edit", true)}
                >
                  编辑
                </Button>
              </Can>
              <Can permission="policy.delete">
                <Button
                  variant="outline"
                  disabled={policyLoading}
                  onClick={() => toggleOpen("delete", true)}
                >
                  删除
                </Button>
              </Can>
            </div>
          )}
        </PageHeader>

        {policy ? (
          <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
            <div className="px-4 py-6 md:px-10 md:py-8">
              <BackButton className="mb-8" />
              <div className="mb-2 flex flex-wrap gap-2">
                {getPolicyTemplates(policy, entitlements).map((template) => (
                  <TooltipBadge
                    key={template}
                    icon={PolicyTemplateIcons[template]}
                    value={PolicyTemplateLabels[template]}
                    variant="secondary"
                    tooltip={PolicyTemplateDescriptions[template]}
                    className="px-1 text-xs"
                  />
                ))}
              </div>
              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <h1 className="font-owners-wide text-2xl font-medium">
                  {policy.attributes.name}
                </h1>
                <Button
                  variant="clipboard"
                  size="clipboard"
                  onClick={() => copyToClipboard(policy.id)}
                  className="w-fit pb-0.5"
                >
                  {policy.id}
                  <Copy className="size-4 pt-0.5 md:size-3" />
                </Button>
              </div>
              <div className="mt-2 flex h-4 items-center text-sm text-content-subdued">
                <Box className="mr-2 size-4 pt-0.5" />
                <span>产品</span>
                {product ? (
                  <GoToButton
                    path="/$accountId/app/products/$id"
                    params={{
                      accountId: keygen.config.id,
                      id: product.id,
                    }}
                    label={product.attributes.name}
                    className="ml-3"
                  />
                ) : (
                  <Skeleton className="mt-1 ml-3 h-6 w-48" />
                )}
              </div>

              <div className="mt-6 space-y-6 md:mt-8">
                {isTimed(policy) && (
                  <Policies.AttributeGroup
                    policy={policy}
                    title="定时授权策略属性"
                    keys={[
                      "duration",
                      "expirationStrategy",
                      "transferStrategy",
                      "expirationBasis",
                      "renewalBasis",
                      "renewalStrategy",
                    ]}
                  />
                )}

                {isNodeLocked(policy) && (
                  <Policies.AttributeGroup
                    policy={policy}
                    title="设备绑定策略属性"
                    keys={[
                      "machineUniquenessStrategy",
                      "machineLeasingStrategy",
                      "componentUniquenessStrategy",
                      "overageStrategy",
                      "machineMatchingStrategy",
                      "processLeasingStrategy",
                      "componentMatchingStrategy",
                    ]}
                  />
                )}

                {isLeaseBased(policy) && (
                  <Policies.AttributeGroup
                    policy={policy}
                    title="心跳属性"
                    keys={[
                      "requireHeartbeat",
                      "heartbeatCullStrategy",
                      "heartbeatResurrectionStrategy",
                      "heartbeatDuration",
                      "heartbeatBasis",
                    ]}
                  />
                )}

                <CollapsibleCard
                  title="权益"
                  footer={
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => toggleOpen("entitlements", true)}
                      className="h-12 w-full rounded-t-none rounded-b-sm border-t border-accent text-sm text-primary transition-colors hover:bg-background-2"
                    >
                      查看全部策略权益
                    </Button>
                  }
                >
                  {entitlementsError ? (
                    <Badge variant="destructive">错误</Badge>
                  ) : entitlementsLoading || entitlementsFetching ? (
                    <div className="flex w-full justify-between">
                      <Skeleton className="h-5 w-48 rounded-sm" />
                      <Skeleton className="h-5 w-24 rounded-sm" />
                    </div>
                  ) : entitlements.length > 0 ? (
                    entitlements.map((entitlement) => (
                      <div
                        key={entitlement.id}
                        className="flex items-center justify-between"
                      >
                        <GoToButton
                          path="/$accountId/app/entitlements/$id"
                          params={{
                            accountId: keygen.config.id,
                            id: entitlement.id,
                          }}
                          label={entitlement.attributes.name}
                        />

                        <Badge className="bg-background-3 px-2 py-1 text-content-muted">
                          {entitlement.attributes.code}
                        </Badge>
                      </div>
                    ))
                  ) : (
                    <span className="px-2 text-sm text-content-subdued">
                      无
                    </span>
                  )}
                </CollapsibleCard>

                <CollapsibleCard title="关联信息">
                  <div className="grid gap-4">
                    <Attribute.Field
                      variant="text"
                      label="环境"
                      value={
                        <ResourceLink
                          linkage={policy?.relationships.environment?.data}
                          emptyLabel="全局"
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="产品"
                      value={
                        <ResourceLink
                          linkage={policy?.relationships.product?.data}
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
                          search={{ policy: id }}
                          label="查看全部"
                        />
                      }
                    />
                  </div>
                </CollapsibleCard>

                <CollapsibleCard title="元数据" contentClass="p-0">
                  <Metadata resource={policy} />
                </CollapsibleCard>
                {isMobile && (
                  <CollapsibleCard title="其他属性" contentClass="space-y-2">
                    {policy ? (
                      <>
                        <CollapsibleMenu title="基本信息" className="space-y-2">
                          <Attribute.Field
                            label="创建时间"
                            variant="none"
                            value={
                              <Attribute.Value
                                type="date"
                                dateStyle="absolute"
                                value={policy.attributes.created}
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
                                value={policy.attributes.updated}
                              />
                            }
                          />
                        </CollapsibleMenu>

                        <Separator className="my-6" dashed />

                        <CollapsibleMenu title="使用条件" className="space-y-2">
                          <Attribute.Field
                            label="CPU 核心数上限"
                            variant="none"
                            value={
                              <TooltipBadge
                                value={policy.attributes.maxCores || "Not set"}
                                variant={
                                  policy.attributes.maxCores
                                    ? "default"
                                    : "disabled"
                                }
                                tooltip={PolicyAttributeDescriptions.maxCores}
                              />
                            }
                          />
                          <Attribute.Field
                            label="内存上限"
                            variant="none"
                            value={
                              <Attribute.Value
                                type="bytes"
                                value={policy.attributes.maxMemory}
                                emptyLabel="未设置"
                                tooltip={PolicyAttributeDescriptions.maxMemory}
                              />
                            }
                          />
                          <Attribute.Field
                            label="磁盘上限"
                            variant="none"
                            value={
                              <Attribute.Value
                                type="bytes"
                                value={policy.attributes.maxDisk}
                                emptyLabel="未设置"
                                tooltip={PolicyAttributeDescriptions.maxDisk}
                              />
                            }
                          />
                          <Attribute.Field
                            label="设备上限"
                            variant="none"
                            value={
                              <TooltipBadge
                                value={
                                  policy.attributes.maxMachines || "Not set"
                                }
                                variant={
                                  policy.attributes.maxMachines
                                    ? "default"
                                    : "disabled"
                                }
                                tooltip={
                                  PolicyAttributeDescriptions.maxMachines
                                }
                              />
                            }
                          />
                          <Attribute.Field
                            label="进程上限"
                            variant="none"
                            value={
                              <TooltipBadge
                                value={
                                  policy.attributes.maxProcesses || "Not set"
                                }
                                variant={
                                  policy.attributes.maxProcesses
                                    ? "default"
                                    : "disabled"
                                }
                                tooltip={
                                  PolicyAttributeDescriptions.maxProcesses
                                }
                              />
                            }
                          />
                          <Attribute.Field
                            label="用户上限"
                            variant="none"
                            value={
                              <TooltipBadge
                                value={policy.attributes.maxUsers || "Not set"}
                                variant={
                                  policy.attributes.maxUsers
                                    ? "default"
                                    : "disabled"
                                }
                                tooltip={PolicyAttributeDescriptions.maxUsers}
                              />
                            }
                          />
                        </CollapsibleMenu>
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
                      filters={{ resource: { type: "policy", id } }}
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
                {policy ? (
                  <>
                    <Property.Section title="基本信息" className="p-4">
                      <Property.Field
                        icon={SquarePlus}
                        label="创建时间"
                        type="date"
                        value={policy.attributes.created}
                      />
                      <Property.Field
                        icon={SquarePen}
                        label="更新时间"
                        type="date"
                        value={policy.attributes.updated}
                      />
                    </Property.Section>

                    <Separator />

                    <Property.Section title="使用条件" className="p-4">
                      <Property.Field
                        icon={Cpu}
                        variant="reverse"
                        label="CPU 核心数上限"
                        emptyLabel="核心数不限"
                        value={policy.attributes.maxCores}
                        tooltip={PolicyAttributeDescriptions.maxCores}
                      />
                      <Property.Field
                        icon={MemoryStick}
                        variant="reverse"
                        label="内存上限"
                        emptyLabel="内存不限"
                        value={
                          policy.attributes.maxMemory == null
                            ? null
                            : formatByteSize(policy.attributes.maxMemory)
                        }
                        hoverValue={
                          policy.attributes.maxMemory == null ||
                          policy.attributes.maxMemory === 0
                            ? undefined
                            : formatRawByteSize(policy.attributes.maxMemory)
                        }
                        tooltip={PolicyAttributeDescriptions.maxMemory}
                      />
                      <Property.Field
                        icon={HardDrive}
                        variant="reverse"
                        label="磁盘上限"
                        emptyLabel="磁盘不限"
                        value={
                          policy.attributes.maxDisk == null
                            ? null
                            : formatByteSize(policy.attributes.maxDisk)
                        }
                        hoverValue={
                          policy.attributes.maxDisk == null ||
                          policy.attributes.maxDisk === 0
                            ? undefined
                            : formatRawByteSize(policy.attributes.maxDisk)
                        }
                        tooltip={PolicyAttributeDescriptions.maxDisk}
                      />
                      <Property.Field
                        icon={Monitor}
                        variant="reverse"
                        label="设备上限"
                        emptyLabel="设备数量不限"
                        value={policy.attributes.maxMachines}
                        tooltip={PolicyAttributeDescriptions.maxMachines}
                      />
                      <Property.Field
                        icon={Repeat}
                        variant="reverse"
                        label="进程上限"
                        emptyLabel="进程数量不限"
                        value={policy.attributes.maxProcesses}
                        tooltip={PolicyAttributeDescriptions.maxProcesses}
                      />
                      <Property.Field
                        icon={Users}
                        variant="reverse"
                        label="用户上限"
                        emptyLabel="用户数量不限"
                        value={policy.attributes.maxUsers}
                        tooltip={PolicyAttributeDescriptions.maxUsers}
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
                    filters={{ resource: { type: "policy", id } }}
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

      {policy && (
        <Policies.Dialog.Advanced
          id={policy.id}
          open={open.attributes}
          onOpenChange={() => toggleOpen("attributes", false)}
        />
      )}

      {policy && (
        <Policies.Dialog.Entitlements
          id={policy.id}
          open={open.entitlements}
          onOpenChange={(value) => toggleOpen("entitlements", value)}
          title={`${policy.attributes.name} entitlements`}
        />
      )}

      <Policies.Form.Edit
        open={open.edit}
        onOpenChange={(value) => toggleOpen("edit", value)}
      />

      <Policies.Form.Duplicate
        open={open.duplicate}
        onOpenChange={(value) => toggleOpen("duplicate", value)}
      />

      <ConfirmationModal
        title={`删除 ${policy?.attributes.name}`}
        description="确定删除此授权策略吗？"
        open={open.delete}
        disabled={policyLoading || productLoading}
        onClose={() => toggleOpen("delete", false)}
        onConfirm={handleDeletePolicy}
        label="删除"
        variant="destructive"
        confirmText={policy?.attributes.name || "delete policy"}
      />
    </section>
  )
}

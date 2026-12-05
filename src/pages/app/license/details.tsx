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
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"

import {
  Ban,
  Cpu,
  Key,
  Logs,
  Copy,
  Menu,
  Hash,
  Users,
  Repeat,
  Shield,
  Monitor,
  GitFork,
  CircleX,
  HardDrive,
  SquarePen,
  CircleOff,
  SquarePlus,
  MemoryStick,
  CircleCheck,
  CirclePause,
  ChevronDown,
  TriangleAlert,
  EllipsisVertical,
} from "lucide-react"

import {
  LicenseStatus,
  LicenseStatusLabels,
  LicenseStatusVariants,
  LicenseStatusDescriptions,
  LicenseAttributeDescriptions,
} from "@/types/licenses"
import { RenewalStrategy } from "@/types/policies"

import { useGetPolicy } from "@/queries/policies"
import {
  useGetLicense,
  useRemoveLicense,
  useSuspendLicense,
  useReinstateLicense,
  useRenewLicense,
  useCheckInLicense,
  useResetUsageLicense,
  useListLicenseEntitlements,
  useListLicenseUsers,
} from "@/queries/licenses"

import { useMobile } from "@/hooks/use-mobile"
import { useSidebarTab } from "@/hooks/use-sidebar-tab"
import { useBackNavigate } from "@/hooks/use-back-navigate"
import { useBreadcrumbBackNavigate } from "@/hooks/use-breadcrumb-back-navigate"

import { toast } from "@/lib/toast"
import { getUserLabel } from "@/lib/users"
import { truncateId } from "@/lib/truncate"
import { copyToClipboard } from "@/lib/clipboard"
import {
  getMachinesLimitDisplay,
  getUsersLimitDisplay,
  getProcessesLimitDisplay,
  getCoresLimitDisplay,
  getMachineMetricCount,
  getMachineCount,
  getUserCount,
  getByteUsageLimit,
  getUsesLimitDisplay,
  isLimitOverridden,
  truncateKey,
} from "@/lib/licenses"

import * as keygen from "@/keygen"
import * as Property from "@/components/property"
import * as Licenses from "@/components/licenses"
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
import CollapsibleMenu from "@/components/collapsible-menu"
import CollapsibleCard from "@/components/collapsible-card"
import ConfirmationModal from "@/components/confirmation-modal"
import LimitBadge, { OverriddenBadge } from "@/components/limit-badge"
import DocumentTitle from "@/components/document-title"

const LicenseStatusIcons: Record<LicenseStatus, React.ReactNode> = {
  [LicenseStatus.Active]: <CircleCheck className="size-3" />,
  [LicenseStatus.Inactive]: <CirclePause className="size-3" />,
  [LicenseStatus.Expiring]: <TriangleAlert className="size-3" />,
  [LicenseStatus.Expired]: <CircleOff className="size-3" />,
  [LicenseStatus.Suspended]: <CircleX className="size-3" />,
  [LicenseStatus.Banned]: <Ban className="size-3" />,
}

export default function LicenseDetails() {
  const { id } = useParams({ from: "/$accountId/app/licenses/$id" })

  const {
    data: license,
    isLoading: licenseLoading,
    isFetching: licenseFetching,
    isError: licenseError,
  } = useGetLicense(id)
  const removeLicense = useRemoveLicense(id)
  const suspendLicense = useSuspendLicense(id)
  const reinstateLicense = useReinstateLicense(id)
  const renewLicense = useRenewLicense(id)
  const checkInLicense = useCheckInLicense(id)
  const resetUsageLicense = useResetUsageLicense(id)

  const policyId = license?.relationships.policy?.data?.id || ""
  const { data: policy } = useGetPolicy(policyId)
  const isRenewable =
    policy?.attributes.renewalStrategy !== RenewalStrategy.NoRenew

  const {
    data: entitlements = [],
    isLoading: entitlementsLoading,
    isFetching: entitlementsFetching,
    isError: entitlementsError,
  } = useListLicenseEntitlements(id)

  const {
    data: licenseUsers = [],
    isLoading: licenseUsersLoading,
    isFetching: licenseUsersFetching,
    isError: licenseUsersError,
  } = useListLicenseUsers(id)

  const back = useBackNavigate()
  const breadcrumbBack = useBreadcrumbBackNavigate()

  const isMobile = useMobile()
  const [tab, setTab] = useSidebarTab()
  const [open, setOpen] = useState({
    edit: false,
    delete: false,
    duplicate: false,
    suspend: false,
    renew: false,
    checkIn: false,
    resetUsage: false,
    attributes: false,
    entitlements: false,
    checkOut: false,
  })

  if (licenseError && !licenseFetching) {
    notFound({ throw: true })
  }

  const toggleOpen = (key: keyof typeof open, value: boolean) => {
    setOpen((prev) => ({ ...prev, [key]: value }))
  }

  const handleDeleteLicense = async () => {
    try {
      await removeLicense.mutateAsync()
      toast({ message: "已删除卡密", variant: "success" })
      await back()
    } catch {
      toast({ message: "卡密删除失败", variant: "error" })
    }
  }

  const handleSuspendLicense = async () => {
    try {
      await suspendLicense.mutateAsync()
      toast({ message: "卡密已停用", variant: "success" })
      toggleOpen("suspend", false)
    } catch {
      toast({ message: "卡密停用失败", variant: "error" })
    }
  }

  const handleReinstateLicense = async () => {
    try {
      await reinstateLicense.mutateAsync()
      toast({ message: "卡密已恢复", variant: "success" })
      toggleOpen("suspend", false)
    } catch {
      toast({ message: "卡密恢复失败", variant: "error" })
    }
  }

  const handleRenewLicense = async () => {
    try {
      await renewLicense.mutateAsync()
      toast({ message: "已续期", variant: "success" })
      toggleOpen("renew", false)
    } catch (e) {
      toast({
        message: "卡密续期失败",
        description: e instanceof Error ? e.message : undefined,
        variant: "error",
      })
    }
  }

  const handleCheckInLicense = async () => {
    try {
      await checkInLicense.mutateAsync()
      toast({ message: "卡密已签到", variant: "success" })
      toggleOpen("checkIn", false)
    } catch (e) {
      toast({
        message: "卡密签到失败",
        description: e instanceof Error ? e.message : undefined,
        variant: "error",
      })
    }
  }

  const handleResetUsageLicense = async () => {
    try {
      await resetUsageLicense.mutateAsync()
      toast({ message: "卡密用量已重置", variant: "success" })
      toggleOpen("resetUsage", false)
    } catch {
      toast({ message: "重置卡密用量失败", variant: "error" })
    }
  }

  const memoryUsageLimit = license
    ? getByteUsageLimit(license, policy, "memory")
    : undefined
  const diskUsageLimit = license
    ? getByteUsageLimit(license, policy, "disk")
    : undefined

  return (
    <section className="flex h-screen w-full">
      <DocumentTitle
        title={`卡密 ${license?.attributes.name || truncateId(id)}`}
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
                  卡密
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {license ? (
                  <BreadcrumbPage className="w-40 truncate md:w-auto">
                    {license.attributes.name || truncateId(id)}
                  </BreadcrumbPage>
                ) : (
                  <Skeleton className="h-6 w-32" />
                )}
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          {isMobile ? (
            <Can.Any
              permissions={[
                "license.create",
                "license.update",
                "license.delete",
                "license.renew",
                "license.suspend",
                "license.reinstate",
                "license.check-in",
                "license.check-out",
                "license.usage.reset",
              ]}
            >
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    disabled={licenseLoading}
                    className="text-content-muted"
                  >
                    <EllipsisVertical className="size-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="mr-4 p-0">
                  <Can permission="license.create">
                    <DropdownMenuItem
                      onClick={(e) => {
                        toggleOpen("duplicate", true)
                        e.currentTarget.blur()
                      }}
                      className="pb-2 text-base"
                    >
                      复制
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </Can>
                  <Can permission="license.update">
                    <DropdownMenuItem
                      onClick={(e) => {
                        toggleOpen("edit", true)
                        e.currentTarget.blur()
                      }}
                      className="pb-2 text-base"
                    >
                      编辑
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </Can>
                  <Can permission="license.delete">
                    <DropdownMenuItem
                      onClick={(e) => {
                        toggleOpen("delete", true)
                        e.currentTarget.blur()
                      }}
                      className="pb-2 text-base text-destructive"
                    >
                      删除
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </Can>
                  {isRenewable && (
                    <Can permission="license.renew">
                      <DropdownMenuItem
                        onClick={(e) => {
                          toggleOpen("renew", true)
                          e.currentTarget.blur()
                        }}
                        className="pb-2 text-base"
                      >
                        续期
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </Can>
                  )}
                  <Can
                    permission={
                      license?.attributes.suspended
                        ? "license.reinstate"
                        : "license.suspend"
                    }
                  >
                    <DropdownMenuItem
                      onClick={(e) => {
                        toggleOpen("suspend", true)
                        e.currentTarget.blur()
                      }}
                      className="pb-2 text-base"
                    >
                      {license?.attributes.suspended ? "恢复" : "停用"}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </Can>
                  {license?.attributes.requireCheckIn && (
                    <Can permission="license.check-in">
                      <DropdownMenuItem
                        onClick={(e) => {
                          toggleOpen("checkIn", true)
                          e.currentTarget.blur()
                        }}
                        className="pb-2 text-base"
                      >
                        签到
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </Can>
                  )}
                  <Can permission="license.check-out">
                    <DropdownMenuItem
                      onClick={(e) => {
                        toggleOpen("checkOut", true)
                        e.currentTarget.blur()
                      }}
                      className="pb-2 text-base"
                    >
                      签出
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </Can>
                  <Can permission="license.usage.reset">
                    <DropdownMenuItem
                      onClick={(e) => {
                        toggleOpen("resetUsage", true)
                        e.currentTarget.blur()
                      }}
                      className="pb-2 text-base"
                    >
                      重置用量
                    </DropdownMenuItem>
                  </Can>
                </DropdownMenuContent>
              </DropdownMenu>
            </Can.Any>
          ) : (
            <div className="flex items-center space-x-2">
              <Can.Any
                permissions={[
                  "license.renew",
                  "license.suspend",
                  "license.reinstate",
                  "license.check-in",
                  "license.check-out",
                  "license.usage.reset",
                ]}
              >
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" disabled={licenseLoading}>
                      操作
                      <ChevronDown className="size-4 transition-transform duration-200 [[data-state=open]_&]:rotate-180" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {isRenewable && (
                      <Can permission="license.renew">
                        <DropdownMenuItem
                          onClick={(e) => {
                            toggleOpen("renew", true)
                            e.currentTarget.blur()
                          }}
                        >
                          续期
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                      </Can>
                    )}
                    <Can
                      permission={
                        license?.attributes.suspended
                          ? "license.reinstate"
                          : "license.suspend"
                      }
                    >
                      <DropdownMenuItem
                        onClick={(e) => {
                          toggleOpen("suspend", true)
                          e.currentTarget.blur()
                        }}
                      >
                        {license?.attributes.suspended ? "恢复" : "停用"}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </Can>
                    {license?.attributes.requireCheckIn && (
                      <Can permission="license.check-in">
                        <DropdownMenuItem
                          onClick={(e) => {
                            toggleOpen("checkIn", true)
                            e.currentTarget.blur()
                          }}
                        >
                          签到
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                      </Can>
                    )}
                    <Can permission="license.check-out">
                      <DropdownMenuItem
                        onClick={(e) => {
                          toggleOpen("checkOut", true)
                          e.currentTarget.blur()
                        }}
                      >
                        签出
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </Can>
                    <Can permission="license.usage.reset">
                      <DropdownMenuItem
                        onClick={(e) => {
                          toggleOpen("resetUsage", true)
                          e.currentTarget.blur()
                        }}
                      >
                        重置用量
                      </DropdownMenuItem>
                    </Can>
                  </DropdownMenuContent>
                </DropdownMenu>
              </Can.Any>
              <Can permission="license.create">
                <Button
                  variant="outline"
                  disabled={licenseLoading}
                  onClick={() => toggleOpen("duplicate", true)}
                >
                  复制
                </Button>
              </Can>
              <Can permission="license.update">
                <Button
                  variant="outline"
                  disabled={licenseLoading}
                  onClick={() => toggleOpen("edit", true)}
                >
                  编辑
                </Button>
              </Can>
              <Can permission="license.delete">
                <Button
                  variant="outline"
                  disabled={licenseLoading}
                  onClick={() => toggleOpen("delete", true)}
                >
                  删除
                </Button>
              </Can>
            </div>
          )}
        </PageHeader>

        {license ? (
          <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
            <div className="px-4 py-6 md:px-10 md:py-8">
              <BackButton className="mb-8" />

              <div className="mb-2 flex flex-wrap gap-2">
                <TooltipBadge
                  icon={LicenseStatusIcons[license.attributes.status]}
                  value={LicenseStatusLabels[license.attributes.status]}
                  variant={LicenseStatusVariants[license.attributes.status]}
                  tooltip={LicenseStatusDescriptions[license.attributes.status]}
                  className="px-1 text-xs"
                />
                {license.attributes.protected && (
                  <TooltipBadge
                    icon={<Shield className="size-3" />}
                    value="受保护"
                    variant="secondary"
                    tooltip={LicenseAttributeDescriptions.protected}
                    className="px-1 text-xs"
                  />
                )}
                {license.attributes.suspended &&
                  license.attributes.status !== LicenseStatus.Suspended && (
                    <TooltipBadge
                      icon={<CircleX className="size-3" />}
                      value="Suspended"
                      variant="destructive"
                      tooltip={LicenseAttributeDescriptions.suspended}
                      className="px-1 text-xs"
                    />
                  )}
              </div>

              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <h1 className="font-owners-wide text-2xl font-medium">
                  {license.attributes.name || (
                    <span className="flex items-center text-lg font-normal text-content-disabled">
                      {"（未命名）"}
                    </span>
                  )}
                </h1>
                <Button
                  variant="clipboard"
                  size="clipboard"
                  onClick={() => copyToClipboard(license.id)}
                  className="w-fit"
                >
                  {license.id}
                  <Copy className="size-4 pt-0.5 md:size-3" />
                </Button>
              </div>

              <div className="mt-2 flex flex-col gap-1 text-sm text-content-subdued md:flex-row md:items-center md:gap-4">
                <Button
                  variant="clipboard"
                  size="clipboard"
                  onClick={() => copyToClipboard(license.attributes.key)}
                  className="w-fit border-none"
                >
                  <Key className="mr-1 size-4" />
                  <span className="font-mono">
                    {truncateKey(license.attributes.key, {
                      maxLength: isMobile ? 24 : 64,
                    })}
                  </span>
                  <Copy className="size-4 pt-0.5 md:size-3" />
                </Button>
              </div>

              <div className="mt-6 space-y-6 md:mt-8">
                <CollapsibleCard title="属性">
                  <div className="md:grid md:grid-cols-2 md:gap-x-6 md:divide-x md:divide-dashed">
                    <div className="space-y-4 md:pr-3">
                      <Attribute.Field
                        label="到期时间"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="date"
                            value={license.attributes.expiry}
                            tooltip={LicenseAttributeDescriptions.expiry}
                            emptyLabel="从未"
                          />
                        }
                      />
                      <Attribute.Field
                        label="最近签到"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="date"
                            value={license.attributes.lastCheckIn}
                            tooltip={LicenseAttributeDescriptions.lastCheckIn}
                            emptyLabel="从未"
                          />
                        }
                      />
                      <Attribute.Field
                        label="最近验证"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="date"
                            value={license.attributes.lastValidated}
                            tooltip={LicenseAttributeDescriptions.lastValidated}
                            emptyLabel="从未"
                          />
                        }
                      />
                    </div>
                    <div className="mt-4 space-y-4 md:mt-0 md:pl-3">
                      <Attribute.Field
                        label="下次签到"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="date"
                            tooltip={LicenseAttributeDescriptions.nextCheckIn}
                            value={license.attributes.nextCheckIn}
                            emptyLabel="无需签到"
                          />
                        }
                      />
                      <Attribute.Field
                        label="版本"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="string"
                            value={license.attributes.version}
                            tooltip={LicenseAttributeDescriptions.version}
                            emptyLabel="未设置"
                          />
                        }
                      />
                    </div>
                  </div>
                  {!keygen.config.isCE && (
                    <CollapsibleMenu title="权限" defaultOpen={false}>
                      {license.attributes.permissions != null &&
                      license.attributes.permissions.length > 0 ? (
                        <div className="flex max-w-full flex-wrap gap-2">
                          {license.attributes.permissions.map(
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

                <CollapsibleCard
                  title="权益"
                  footer={
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => toggleOpen("entitlements", true)}
                      className="h-12 w-full rounded-t-none rounded-b-sm border-t border-accent text-sm text-primary transition-colors hover:bg-background-2"
                    >
                      查看全部卡密权益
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

                <CollapsibleCard
                  title="用户"
                  subtitle={
                    <Badge className="ml-2 min-h-5 min-w-5 text-sm text-content-muted">
                      {licenseUsers.length}
                    </Badge>
                  }
                >
                  {licenseUsersError ? (
                    <Badge variant="destructive">错误</Badge>
                  ) : licenseUsersLoading || licenseUsersFetching ? (
                    <div className="flex w-full justify-between">
                      <Skeleton className="h-5 w-48 rounded-sm" />
                      <Skeleton className="h-5 w-24 rounded-sm" />
                    </div>
                  ) : licenseUsers.length > 0 ? (
                    <div className="grid gap-2">
                      {licenseUsers.map((user) => (
                        <GoToButton
                          key={user.id}
                          path="/$accountId/app/users/$id"
                          params={{ accountId: keygen.config.id, id: user.id }}
                          label={getUserLabel(user)}
                        />
                      ))}
                    </div>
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
                          linkage={license.relationships.environment?.data}
                          emptyLabel="全局"
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="产品"
                      value={
                        <ResourceLink
                          linkage={license.relationships.product?.data}
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="授权策略"
                      value={
                        <ResourceLink
                          linkage={license.relationships.policy?.data}
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="分组"
                      value={
                        <ResourceLink
                          linkage={license.relationships.group?.data}
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="所有者"
                      value={
                        <ResourceLink
                          linkage={license.relationships.owner?.data}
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
                          search={{ license: id }}
                          label="查看全部"
                        />
                      }
                    />
                  </div>
                </CollapsibleCard>

                <CollapsibleCard title="元数据" contentClass="p-0">
                  <Metadata resource={license} />
                </CollapsibleCard>

                {isMobile && (
                  <CollapsibleCard title="其他属性" contentClass="space-y-2">
                    {license ? (
                      <>
                        <CollapsibleMenu title="基本信息" className="space-y-2">
                          <Attribute.Field
                            label="创建时间"
                            variant="none"
                            value={
                              <Attribute.Value
                                type="date"
                                dateStyle="absolute"
                                value={license.attributes.created}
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
                                value={license.attributes.updated}
                              />
                            }
                          />
                        </CollapsibleMenu>

                        <Separator className="my-4" dashed />

                        <CollapsibleMenu title="使用限额" className="space-y-2">
                          <Attribute.Field
                            label="CPU 核心数"
                            variant="none"
                            value={
                              <span className="flex items-center gap-1.5">
                                <TooltipBadge
                                  value={getCoresLimitDisplay(
                                    license,
                                    policy,
                                    getMachineMetricCount(license, "cores"),
                                  )}
                                  variant={
                                    license.attributes.maxCores ||
                                    policy?.attributes.maxCores
                                      ? "default"
                                      : "disabled"
                                  }
                                  tooltip={
                                    LicenseAttributeDescriptions.maxCores
                                  }
                                />
                                {isLimitOverridden(
                                  license.attributes.maxCores,
                                  policy?.attributes.maxCores,
                                ) && <OverriddenBadge />}
                              </span>
                            }
                          />
                          <Attribute.Field
                            label="内存"
                            variant="none"
                            value={
                              memoryUsageLimit && (
                                <LimitBadge {...memoryUsageLimit} />
                              )
                            }
                          />
                          <Attribute.Field
                            label="磁盘"
                            variant="none"
                            value={
                              diskUsageLimit && (
                                <LimitBadge {...diskUsageLimit} />
                              )
                            }
                          />
                          <Attribute.Field
                            label="设备"
                            variant="none"
                            value={
                              <span className="flex items-center gap-1.5">
                                <TooltipBadge
                                  value={getMachinesLimitDisplay(
                                    license,
                                    policy,
                                    getMachineCount(license),
                                  )}
                                  variant={
                                    license.attributes.maxMachines ||
                                    policy?.attributes.maxMachines
                                      ? "default"
                                      : "disabled"
                                  }
                                  tooltip={
                                    LicenseAttributeDescriptions.maxMachines
                                  }
                                />
                                {isLimitOverridden(
                                  license.attributes.maxMachines,
                                  policy?.attributes.maxMachines,
                                ) && <OverriddenBadge />}
                              </span>
                            }
                          />
                          <Attribute.Field
                            label="进程"
                            variant="none"
                            value={
                              <span className="flex items-center gap-1.5">
                                <TooltipBadge
                                  value={getProcessesLimitDisplay(
                                    license,
                                    policy,
                                  )}
                                  variant={
                                    license.attributes.maxProcesses ||
                                    policy?.attributes.maxProcesses
                                      ? "default"
                                      : "disabled"
                                  }
                                  tooltip={
                                    LicenseAttributeDescriptions.maxProcesses
                                  }
                                />
                                {isLimitOverridden(
                                  license.attributes.maxProcesses,
                                  policy?.attributes.maxProcesses,
                                ) && <OverriddenBadge />}
                              </span>
                            }
                          />
                          <Attribute.Field
                            label="用户"
                            variant="none"
                            value={
                              <span className="flex items-center gap-1.5">
                                <TooltipBadge
                                  value={getUsersLimitDisplay(
                                    license,
                                    policy,
                                    getUserCount(license),
                                  )}
                                  variant={
                                    license.attributes.maxUsers ||
                                    policy?.attributes.maxUsers
                                      ? "default"
                                      : "disabled"
                                  }
                                  tooltip={
                                    LicenseAttributeDescriptions.maxUsers
                                  }
                                />
                                {isLimitOverridden(
                                  license.attributes.maxUsers,
                                  policy?.attributes.maxUsers,
                                ) && <OverriddenBadge />}
                              </span>
                            }
                          />
                          <Attribute.Field
                            label="使用次数"
                            variant="none"
                            value={
                              <span className="flex items-center gap-1.5">
                                <TooltipBadge
                                  value={getUsesLimitDisplay(license, policy)}
                                  variant={
                                    license.attributes.maxUses ||
                                    policy?.attributes.maxUses
                                      ? "default"
                                      : "disabled"
                                  }
                                  tooltip={LicenseAttributeDescriptions.maxUses}
                                />
                                {isLimitOverridden(
                                  license.attributes.maxUses,
                                  policy?.attributes.maxUses,
                                ) && <OverriddenBadge />}
                              </span>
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
                      filters={{ resource: { type: "license", id } }}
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
                {license ? (
                  <>
                    <Property.Section title="基本信息" className="p-4">
                      <Property.Field
                        icon={SquarePlus}
                        label="创建时间"
                        type="date"
                        value={license.attributes.created}
                      />
                      <Property.Field
                        icon={SquarePen}
                        label="更新时间"
                        type="date"
                        value={license.attributes.updated}
                      />
                    </Property.Section>

                    <Separator />

                    <Property.Section title="使用限额" className="p-4">
                      <Property.Field
                        icon={Cpu}
                        label="个核心"
                        variant="reverse"
                        value={getCoresLimitDisplay(
                          license,
                          policy,
                          getMachineMetricCount(license, "cores"),
                        )}
                        tooltip={LicenseAttributeDescriptions.maxCores}
                        suffix={
                          isLimitOverridden(
                            license.attributes.maxCores,
                            policy?.attributes.maxCores,
                          ) && <OverriddenBadge />
                        }
                      />
                      <Property.Field
                        icon={MemoryStick}
                        label="内存"
                        variant="reverse"
                        value={memoryUsageLimit?.value}
                        hoverValue={memoryUsageLimit?.hoverValue}
                        tooltip={memoryUsageLimit?.tooltip}
                        suffix={
                          memoryUsageLimit?.overridden && <OverriddenBadge />
                        }
                      />
                      <Property.Field
                        icon={HardDrive}
                        label="磁盘"
                        variant="reverse"
                        value={diskUsageLimit?.value}
                        hoverValue={diskUsageLimit?.hoverValue}
                        tooltip={diskUsageLimit?.tooltip}
                        suffix={
                          diskUsageLimit?.overridden && <OverriddenBadge />
                        }
                      />
                      <Property.Field
                        icon={Monitor}
                        label="台设备"
                        variant="reverse"
                        value={getMachinesLimitDisplay(
                          license,
                          policy,
                          getMachineCount(license),
                        )}
                        tooltip={LicenseAttributeDescriptions.maxMachines}
                        suffix={
                          isLimitOverridden(
                            license.attributes.maxMachines,
                            policy?.attributes.maxMachines,
                          ) && <OverriddenBadge />
                        }
                      />
                      <Property.Field
                        icon={Users}
                        label="名用户"
                        variant="reverse"
                        value={getUsersLimitDisplay(
                          license,
                          policy,
                          getUserCount(license),
                        )}
                        tooltip={LicenseAttributeDescriptions.maxUsers}
                        suffix={
                          isLimitOverridden(
                            license.attributes.maxUsers,
                            policy?.attributes.maxUsers,
                          ) && <OverriddenBadge />
                        }
                      />
                      <Property.Field
                        icon={Hash}
                        label="次"
                        variant="reverse"
                        value={getUsesLimitDisplay(license, policy)}
                        tooltip={LicenseAttributeDescriptions.maxUses}
                        suffix={
                          isLimitOverridden(
                            license.attributes.maxUses,
                            policy?.attributes.maxUses,
                          ) && <OverriddenBadge />
                        }
                      />
                      <Property.Field
                        icon={Repeat}
                        label="个进程"
                        variant="reverse"
                        value={getProcessesLimitDisplay(license, policy)}
                        tooltip={LicenseAttributeDescriptions.maxProcesses}
                        suffix={
                          isLimitOverridden(
                            license.attributes.maxProcesses,
                            policy?.attributes.maxProcesses,
                          ) && <OverriddenBadge />
                        }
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
                    filters={{ resource: { type: "license", id } }}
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

      <Licenses.Form.Edit
        open={open.edit}
        onOpenChange={(value) => toggleOpen("edit", value)}
      />

      <Licenses.Form.Duplicate
        open={open.duplicate}
        onOpenChange={(value) => toggleOpen("duplicate", value)}
      />

      {license && (
        <ConfirmationModal
          title={`删除 ${license.attributes.name || truncateId(id)}`}
          description="确定删除此卡密吗？"
          open={open.delete}
          disabled={licenseLoading}
          onClose={() => toggleOpen("delete", false)}
          onConfirm={handleDeleteLicense}
          label="删除"
          variant="destructive"
          confirmText={license.attributes.name || "delete license"}
        />
      )}

      {license && (
        <ConfirmationModal
          title={`${license.attributes.suspended ? "Reinstate" : "Suspend"} ${license.attributes.name || truncateId(id)}`}
          description={
            license.attributes.suspended
              ? "确定恢复这张卡密吗？"
              : "确定停用这张卡密吗？停用后卡密将无法通过授权验证。"
          }
          open={open.suspend}
          disabled={suspendLicense.isPending || reinstateLicense.isPending}
          onClose={() => toggleOpen("suspend", false)}
          onConfirm={
            license.attributes.suspended
              ? handleReinstateLicense
              : handleSuspendLicense
          }
          label={license.attributes.suspended ? "恢复" : "停用"}
          variant={license.attributes.suspended ? "default" : "destructive"}
        />
      )}

      {license && (
        <ConfirmationModal
          title={`续期 ${license.attributes.name || truncateId(id)}`}
          description="确定为这张卡密续期吗？"
          open={open.renew}
          disabled={renewLicense.isPending}
          onClose={() => toggleOpen("renew", false)}
          onConfirm={handleRenewLicense}
          label="续期"
          variant="default"
        />
      )}

      {license && (
        <ConfirmationModal
          title={`签到 ${license.attributes.name || truncateId(id)}`}
          description="确定为此卡密签到吗？签到时间窗口将重置。"
          open={open.checkIn}
          disabled={checkInLicense.isPending}
          onClose={() => toggleOpen("checkIn", false)}
          onConfirm={handleCheckInLicense}
          label="签到"
          variant="default"
        />
      )}

      {license && (
        <ConfirmationModal
          title={`重置用量 ${license.attributes.name || truncateId(id)}`}
          description="确定重置这张卡密的用量吗？使用次数将归零。"
          open={open.resetUsage}
          disabled={resetUsageLicense.isPending}
          onClose={() => toggleOpen("resetUsage", false)}
          onConfirm={handleResetUsageLicense}
          label="重置用量"
          variant="default"
        />
      )}

      {license && (
        <Licenses.Form.CheckOut
          open={open.checkOut}
          onOpenChange={(value) => toggleOpen("checkOut", value)}
        />
      )}

      {license && (
        <Licenses.Dialog.Advanced
          id={license.id}
          open={open.attributes}
          onOpenChange={() => toggleOpen("attributes", false)}
        />
      )}

      {license && (
        <Licenses.Dialog.Entitlements
          id={license.id}
          open={open.entitlements}
          onOpenChange={(value) => toggleOpen("entitlements", value)}
          title={`${license.attributes.name || truncateId(id)} 的权益`}
        />
      )}
    </section>
  )
}

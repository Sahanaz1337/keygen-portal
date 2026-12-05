import { useState } from "react"
import { useParams, notFound } from "@tanstack/react-router"

import { Badge } from "@/components/ui/badge"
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
  DropdownMenuSeparator,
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
  Ban,
  Copy,
  Logs,
  Menu,
  GitFork,
  SquarePen,
  SquarePlus,
  CircleCheck,
  ChevronDown,
  CirclePause,
  EllipsisVertical,
} from "lucide-react"

import {
  UserAttributeDescriptions,
  UserStatus,
  UserStatusLabels,
  UserStatusVariants,
  UserStatusDescriptions,
  UserRoleLabels,
  WildcardPermission,
} from "@/types/users"

import {
  useGetUser,
  useListUserProducts,
  useRemoveUser,
  useBanUser,
  useUnbanUser,
  useForgotPassword,
} from "@/queries/users"

import { useMobile } from "@/hooks/use-mobile"
import { useSidebarTab } from "@/hooks/use-sidebar-tab"
import { useBackNavigate } from "@/hooks/use-back-navigate"
import { useBreadcrumbBackNavigate } from "@/hooks/use-breadcrumb-back-navigate"

import { toast } from "@/lib/toast"
import { copyToClipboard } from "@/lib/clipboard"

import * as keygen from "@/keygen"
import * as Users from "@/components/users"
import * as Property from "@/components/property"
import * as Attribute from "@/components/attribute"
import * as EventLogs from "@/components/event-logs"
import Can from "@/components/can"
import Metadata from "@/components/metadata"
import PageHeader from "@/components/page-header"
import TabsSwitch from "@/components/tabs-switch"
import BackButton from "@/components/back-button"
import GoToButton from "@/components/go-to-button"
import TooltipBadge from "@/components/tooltip-badge"
import ResourceLink from "@/components/resource-link"
import CollapsibleMenu from "@/components/collapsible-menu"
import CollapsibleCard from "@/components/collapsible-card"
import ConfirmationModal from "@/components/confirmation-modal"
import DocumentTitle from "@/components/document-title"

const UserStatusIcons: Record<UserStatus, React.ReactNode> = {
  [UserStatus.Active]: <CircleCheck className="size-3" />,
  [UserStatus.Inactive]: <CirclePause className="size-3" />,
  [UserStatus.Banned]: <Ban className="size-3" />,
}

export default function UserDetails() {
  const { id } = useParams({ from: "/$accountId/app/users/$id" })
  const {
    data: user,
    isLoading: userLoading,
    isFetching: userFetching,
    isError: userError,
  } = useGetUser(id)

  const {
    data: userProducts = [],
    isLoading: userProductsLoading,
    isFetching: userProductsFetching,
    isError: userProductsError,
  } = useListUserProducts(id)
  const deleteUser = useRemoveUser(id)
  const banUser = useBanUser(id)
  const unbanUser = useUnbanUser(id)
  const resetPassword = useForgotPassword()
  const back = useBackNavigate()
  const breadcrumbBack = useBreadcrumbBackNavigate()

  const isMobile = useMobile()
  const [tab, setTab] = useSidebarTab()
  const [open, setOpen] = useState({
    edit: false,
    delete: false,
    attributes: false,
    resetPassword: false,
    ban: false,
    unban: false,
  })

  if (userError && !userFetching) {
    notFound({ throw: true })
  }

  const toggleOpen = (key: keyof typeof open, value: boolean) => {
    setOpen((prev) => ({ ...prev, [key]: value }))
  }

  const handleDeleteUser = () => {
    deleteUser.mutate(undefined, {
      onSuccess: async () => {
        toast({
          message: "已删除用户",
          variant: "success",
        })

        await back()
      },
    })
  }

  const handleBanUser = async () => {
    try {
      await banUser.mutateAsync()
      toast({ message: "用户已封禁", variant: "success" })
      toggleOpen("ban", false)
    } catch {
      toast({ message: "封禁用户失败", variant: "error" })
    }
  }

  const handleUnbanUser = async () => {
    try {
      await unbanUser.mutateAsync()
      toast({ message: "已解除用户封禁", variant: "success" })
      toggleOpen("unban", false)
    } catch {
      toast({ message: "解除封禁失败", variant: "error" })
    }
  }

  const handleResetPassword = async () => {
    if (!user?.attributes.email) return

    try {
      await resetPassword.mutateAsync({ email: user.attributes.email })
      toast({ message: "密码重置邮件已发送", variant: "success" })
      toggleOpen("resetPassword", false)
    } catch {
      toast({ message: "发送密码重置邮件失败", variant: "error" })
    }
  }

  return (
    <section className="flex h-screen w-full">
      <DocumentTitle
        title={`用户 ${user?.attributes.fullName || user?.attributes.email || id}`}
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
                  用户
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {user ? (
                  <BreadcrumbPage className="w-40 truncate md:w-auto">
                    {user?.attributes.fullName || user?.attributes.email}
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
                "user.ban",
                "user.password.reset",
                "user.update",
                "user.delete",
              ]}
            >
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    disabled={userLoading}
                    className="text-content-muted"
                  >
                    <EllipsisVertical className="size-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="mr-4 p-0">
                  {user?.attributes.status === UserStatus.Banned ? (
                    <Can permission="user.unban">
                      <DropdownMenuItem
                        onClick={(e) => {
                          toggleOpen("unban", true)
                          e.currentTarget.blur()
                        }}
                        className="pb-2 text-base"
                      >
                        解除封禁
                      </DropdownMenuItem>
                      <Separator />
                    </Can>
                  ) : (
                    <Can permission="user.ban">
                      <DropdownMenuItem
                        onClick={(e) => {
                          toggleOpen("ban", true)
                          e.currentTarget.blur()
                        }}
                        className="pb-2 text-base"
                      >
                        封禁
                      </DropdownMenuItem>
                      <Separator />
                    </Can>
                  )}
                  <Can permission="user.password.reset">
                    <DropdownMenuItem
                      onClick={(e) => {
                        toggleOpen("resetPassword", true)
                        e.currentTarget.blur()
                      }}
                      className="pb-2 text-base"
                    >
                      重置密码
                    </DropdownMenuItem>
                    <Separator />
                  </Can>
                  <Can permission="user.update">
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
                  <Can permission="user.delete">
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
            </Can.Any>
          ) : (
            <div className="flex items-center space-x-2">
              <Can.Any permissions={["user.ban", "user.password.reset"]}>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" disabled={userLoading}>
                      操作
                      <ChevronDown className="size-4 transition-transform duration-200 [[data-state=open]_&]:rotate-180" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {user?.attributes.status === UserStatus.Banned ? (
                      <Can permission="user.unban">
                        <DropdownMenuItem
                          onClick={(e) => {
                            toggleOpen("unban", true)
                            e.currentTarget.blur()
                          }}
                        >
                          解除封禁
                        </DropdownMenuItem>
                      </Can>
                    ) : (
                      <Can permission="user.ban">
                        <DropdownMenuItem
                          onClick={(e) => {
                            toggleOpen("ban", true)
                            e.currentTarget.blur()
                          }}
                        >
                          封禁
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                      </Can>
                    )}
                    <Can permission="user.password.reset">
                      <DropdownMenuItem
                        onClick={(e) => {
                          toggleOpen("resetPassword", true)
                          e.currentTarget.blur()
                        }}
                      >
                        重置密码
                      </DropdownMenuItem>
                    </Can>
                  </DropdownMenuContent>
                </DropdownMenu>
              </Can.Any>
              <Can permission="user.update">
                <Button
                  variant="outline"
                  disabled={userLoading}
                  onClick={() => toggleOpen("edit", true)}
                >
                  编辑
                </Button>
              </Can>
              <Can permission="user.delete">
                <Button
                  variant="outline"
                  disabled={userLoading}
                  onClick={() => toggleOpen("delete", true)}
                >
                  删除
                </Button>
              </Can>
            </div>
          )}
        </PageHeader>

        {user ? (
          <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
            <div className="px-4 py-6 md:px-10 md:py-8">
              <BackButton className="mb-8" />

              <div className="flex flex-wrap items-center gap-1">
                <TooltipBadge
                  icon={UserStatusIcons[user.attributes.status]}
                  value={UserStatusLabels[user.attributes.status]}
                  variant={UserStatusVariants[user.attributes.status]}
                  tooltip={UserStatusDescriptions[user.attributes.status]}
                  className="px-1 text-xs"
                />
              </div>

              <div className="mt-2 flex flex-col gap-3 md:flex-row md:items-center">
                <h1 className="font-owners-wide text-2xl font-medium">
                  {user?.attributes.fullName || user?.attributes.email}
                </h1>
                <Button
                  variant="clipboard"
                  size="clipboard"
                  onClick={() => copyToClipboard(user.id)}
                  className="w-fit pb-0.5"
                >
                  {user.id}
                  <Copy className="size-4 pt-0.5 md:size-3" />
                </Button>
              </div>

              <div className="mt-6 space-y-6 md:mt-8">
                <CollapsibleCard title="个人档案">
                  <div className="flex flex-col space-y-4 md:flex-row md:space-y-0">
                    <div className="flex-1 space-y-4">
                      <Attribute.Field
                        label="电子邮箱"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="raw"
                            value={user.attributes.email}
                            tooltip={UserAttributeDescriptions.email}
                          />
                        }
                      />
                      <Attribute.Field
                        label="名"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="string"
                            value={user.attributes.firstName}
                            tooltip={UserAttributeDescriptions.firstName}
                          />
                        }
                      />
                      <Attribute.Field
                        label="姓"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="string"
                            value={user.attributes.lastName}
                            tooltip={UserAttributeDescriptions.lastName}
                          />
                        }
                      />
                    </div>

                    <div className="mx-4 hidden md:block">
                      <Separator orientation="vertical" dashed={true} />
                    </div>

                    <div className="flex-1 space-y-4">
                      <Attribute.Field
                        label="角色"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="string"
                            value={UserRoleLabels[user.attributes.role]}
                            tooltip={UserAttributeDescriptions.role}
                          />
                        }
                      />
                    </div>
                  </div>
                  {!keygen.config.isCE && (
                    <CollapsibleMenu title="权限" defaultOpen={false}>
                      {user.attributes.permissions != null &&
                      user.attributes.permissions.length > 0 ? (
                        <div className="flex max-w-full flex-wrap gap-2">
                          {user.attributes.permissions.map(
                            (permission, index) => (
                              <Badge
                                key={index}
                                className="text-sm text-content-muted"
                              >
                                {permission === WildcardPermission
                                  ? "全部权限"
                                  : permission}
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
                  title="产品"
                  subtitle={
                    <Badge className="ml-2 min-h-5 min-w-5 text-sm text-content-muted">
                      {userProducts.length}
                    </Badge>
                  }
                >
                  {userProductsError ? (
                    <Badge variant="destructive">错误</Badge>
                  ) : userProductsLoading || userProductsFetching ? (
                    <div className="flex w-full justify-between">
                      <Skeleton className="h-5 w-48 rounded-sm" />
                      <Skeleton className="h-5 w-24 rounded-sm" />
                    </div>
                  ) : userProducts.length > 0 ? (
                    <div className="grid gap-2">
                      {userProducts.map((product) => (
                        <GoToButton
                          key={product.id}
                          path="/$accountId/app/products/$id"
                          params={{
                            accountId: keygen.config.id,
                            id: product.id,
                          }}
                          label={product.attributes.name}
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
                          linkage={user.relationships.environment?.data}
                          emptyLabel="全局"
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="分组"
                      value={
                        <ResourceLink
                          linkage={user.relationships.group?.data}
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
                          search={{ user: id }}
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
                          search={{ user: id }}
                          label="查看全部"
                        />
                      }
                    />
                  </div>
                </CollapsibleCard>

                <CollapsibleCard title="元数据" contentClass="p-0">
                  <Metadata resource={user} />
                </CollapsibleCard>

                {isMobile && (
                  <CollapsibleCard title="其他属性" contentClass="space-y-2">
                    {user ? (
                      <CollapsibleMenu title="基本信息" className="space-y-2">
                        <Attribute.Field
                          label="创建时间"
                          variant="none"
                          value={
                            <Attribute.Value
                              type="date"
                              dateStyle="absolute"
                              value={user.attributes.created}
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
                              value={user.attributes.updated}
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
                      filters={{ resource: { type: "user", id } }}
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
                {user ? (
                  <>
                    <Property.Section title="基本信息" className="p-4">
                      <Property.Field
                        icon={SquarePlus}
                        label="创建时间"
                        type="date"
                        value={user.attributes.created}
                      />
                      <Property.Field
                        icon={SquarePen}
                        label="更新时间"
                        type="date"
                        value={user.attributes.updated}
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
                    filters={{ resource: { type: "user", id } }}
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

      <Users.Form.Edit
        id={id}
        open={open.edit}
        onOpenChange={(value) => toggleOpen("edit", value)}
      />

      <ConfirmationModal
        title={`删除 ${user?.attributes.fullName || user?.attributes.email}`}
        description="确定删除这个用户吗？此操作无法撤销，关联的卡密和设备也会被删除。"
        open={open.delete}
        disabled={userLoading}
        onClose={() => toggleOpen("delete", false)}
        onConfirm={handleDeleteUser}
        label="删除"
        variant="destructive"
        confirmText={user?.attributes.email || "delete user"}
      />

      {user && (
        <Users.Dialog.Advanced
          id={user.id}
          open={open.attributes}
          onOpenChange={() => toggleOpen("attributes", false)}
        />
      )}

      <ConfirmationModal
        title="重置密码"
        description={`Are you sure you want to send password reset instructions to ${user?.attributes.email}?`}
        open={open.resetPassword}
        disabled={userLoading || resetPassword.isPending}
        onClose={() => toggleOpen("resetPassword", false)}
        onConfirm={handleResetPassword}
      />

      <ConfirmationModal
        title={`封禁 ${user?.attributes.fullName || user?.attributes.email}?`}
        description="确定封禁该用户吗？封禁后该用户无法通过 API 验证。"
        open={open.ban}
        disabled={banUser.isPending}
        onClose={() => toggleOpen("ban", false)}
        onConfirm={handleBanUser}
        variant="destructive"
      />

      <ConfirmationModal
        title={`解除封禁 ${user?.attributes.fullName || user?.attributes.email}?`}
        description="确定解除此用户的封禁吗？用户将恢复 API 登录能力。"
        open={open.unban}
        disabled={unbanUser.isPending}
        onClose={() => toggleOpen("unban", false)}
        onConfirm={handleUnbanUser}
      />
    </section>
  )
}

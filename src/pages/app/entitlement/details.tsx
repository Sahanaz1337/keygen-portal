import * as keygen from "@/keygen"
import { useState } from "react"
import { useParams, notFound } from "@tanstack/react-router"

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
  GitFork,
  Logs,
  Copy,
  SquarePlus,
  SquarePen,
  EllipsisVertical,
} from "lucide-react"

import { EntitlementAttributeDescriptions } from "@/types/entitlements"

import { useMobile } from "@/hooks/use-mobile"
import { useSidebarTab } from "@/hooks/use-sidebar-tab"
import { useBackNavigate } from "@/hooks/use-back-navigate"
import { useBreadcrumbBackNavigate } from "@/hooks/use-breadcrumb-back-navigate"
import { useGetEntitlement, useRemoveEntitlement } from "@/queries/entitlements"

import { toast } from "@/lib/toast"
import { copyToClipboard } from "@/lib/clipboard"

import * as Property from "@/components/property"
import * as EventLogs from "@/components/event-logs"
import * as Attribute from "@/components/attribute"
import * as Entitlements from "@/components/entitlements"
import Can from "@/components/can"
import Metadata from "@/components/metadata"
import PageHeader from "@/components/page-header"
import TabsSwitch from "@/components/tabs-switch"
import BackButton from "@/components/back-button"
import ResourceLink from "@/components/resource-link"
import CollapsibleCard from "@/components/collapsible-card"
import ConfirmationModal from "@/components/confirmation-modal"
import DocumentTitle from "@/components/document-title"

export default function EntitlementDetails() {
  const { id } = useParams({
    from: "/$accountId/app/entitlements/$id",
  })
  const {
    data: entitlement,
    isLoading: entitlementLoading,
    isFetching: entitlementFetching,
    isError: entitlementError,
  } = useGetEntitlement(id)

  const deleteEntitlement = useRemoveEntitlement(id)

  const back = useBackNavigate()
  const breadcrumbBack = useBreadcrumbBackNavigate()

  const isMobile = useMobile()
  const [tab, setTab] = useSidebarTab()
  const [open, setOpen] = useState({
    edit: false,
    delete: false,
    attributes: false,
  })

  if (entitlementError && !entitlementFetching) {
    notFound({ throw: true })
  }

  const toggleOpen = (key: keyof typeof open, value: boolean) => {
    setOpen((prev) => ({ ...prev, [key]: value }))
  }

  const handleDeleteEntitlement = () => {
    if (!entitlement) return

    deleteEntitlement.mutate(undefined, {
      onSuccess: async () => {
        toast({
          message: "已删除权益",
          variant: "success",
        })
        await back()
      },
    })
  }

  return (
    <section className="flex h-screen w-full">
      <DocumentTitle title={`权益 ${entitlement?.attributes.name || id}`} />
      <div className="flex min-w-0 flex-1 flex-col">
        <PageHeader>
          <Breadcrumb className="flex-1">
            <BreadcrumbList className="text-base">
              <BreadcrumbItem>
                <BreadcrumbLink
                  className="cursor-pointer"
                  onClick={() => breadcrumbBack()}
                >
                  权益
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {entitlement ? (
                  <BreadcrumbPage>{entitlement.attributes.name}</BreadcrumbPage>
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
                  disabled={entitlementLoading}
                  className="text-content-muted"
                >
                  <EllipsisVertical className="size-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="mr-4 p-0">
                <Can permission="entitlement.update">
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
                <Can permission="entitlement.delete">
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
              <Can permission="entitlement.update">
                <Button
                  variant="outline"
                  disabled={entitlementLoading}
                  onClick={() => toggleOpen("edit", true)}
                >
                  编辑
                </Button>
              </Can>
              <Can permission="entitlement.delete">
                <Button
                  variant="outline"
                  disabled={entitlementLoading}
                  onClick={() => toggleOpen("delete", true)}
                >
                  删除
                </Button>
              </Can>
            </div>
          )}
        </PageHeader>

        {entitlement ? (
          <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
            <div className="px-4 py-6 md:px-10 md:py-8">
              <BackButton className="mb-8" />

              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <h1 className="font-owners-wide text-2xl font-medium">
                  {entitlement.attributes.name}
                </h1>
                <Button
                  variant="clipboard"
                  size="clipboard"
                  onClick={() => copyToClipboard(entitlement.id)}
                  className="w-fit pb-0.5"
                >
                  {entitlement.id}
                  <Copy className="size-4 pt-0.5 md:size-3" />
                </Button>
              </div>

              <div className="mt-6 space-y-6 md:mt-8">
                <CollapsibleCard title="属性">
                  <Attribute.Field
                    variant="none"
                    label="代码"
                    value={
                      <Attribute.Value
                        type="raw"
                        value={entitlement.attributes.code}
                        tooltip={EntitlementAttributeDescriptions.code}
                      />
                    }
                  />
                </CollapsibleCard>

                <CollapsibleCard title="关联信息">
                  <div className="grid gap-4">
                    <Attribute.Field
                      variant="text"
                      label="环境"
                      value={
                        <ResourceLink
                          linkage={entitlement.relationships.environment?.data}
                          emptyLabel="全局"
                        />
                      }
                    />
                  </div>
                </CollapsibleCard>

                <CollapsibleCard title="元数据" contentClass="p-0">
                  <Metadata resource={entitlement} />
                </CollapsibleCard>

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
                {entitlement ? (
                  <>
                    <Property.Section title="基本信息" className="p-4">
                      <Property.Field
                        icon={SquarePlus}
                        label="创建时间"
                        type="date"
                        value={entitlement.attributes.created}
                      />
                      <Property.Field
                        icon={SquarePen}
                        label="更新时间"
                        type="date"
                        value={entitlement.attributes.updated}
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
                    filters={{ resource: { type: "entitlement", id } }}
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

      <Entitlements.Form.Edit
        open={open.edit}
        onOpenChange={(value) => toggleOpen("edit", value)}
      />

      <ConfirmationModal
        title={`删除 ${entitlement?.attributes.name}`}
        description="确定删除此权益吗？"
        open={open.delete}
        disabled={entitlementLoading}
        onClose={() => toggleOpen("delete", false)}
        onConfirm={handleDeleteEntitlement}
        label="删除"
        variant="destructive"
        confirmText={entitlement?.attributes.name || "delete entitlement"}
      />

      {entitlement && (
        <Entitlements.Dialog.Advanced
          id={entitlement.id}
          open={open.attributes}
          onOpenChange={() => toggleOpen("attributes", false)}
        />
      )}
    </section>
  )
}

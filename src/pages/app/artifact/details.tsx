import { useState } from "react"
import { useParams, notFound } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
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
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"

import {
  Logs,
  Menu,
  Copy,
  GitFork,
  SquarePen,
  SquarePlus,
  EllipsisVertical,
  Tag,
  CircleDashed,
  CircleCheck,
  CircleX,
} from "lucide-react"

import {
  ArtifactStatus,
  ArtifactAttributeDescriptions,
  ArtifactStatusLabels,
  ArtifactStatusVariants,
  ArtifactStatusDescriptions,
} from "@/types/artifacts"
import { ReleaseStatus } from "@/types/releases"

import * as keygen from "@/keygen"

import { useGetRelease } from "@/queries/releases"
import {
  useGetArtifact,
  useRemoveArtifact,
  useDownloadArtifact,
} from "@/queries/artifacts"

import { useMobile } from "@/hooks/use-mobile"
import { useSidebarTab } from "@/hooks/use-sidebar-tab"
import { useBackNavigate } from "@/hooks/use-back-navigate"
import { useBreadcrumbBackNavigate } from "@/hooks/use-breadcrumb-back-navigate"

import { toast } from "@/lib/toast"
import { copyToClipboard } from "@/lib/clipboard"
import { openDownloadUrl } from "@/lib/download"
import { getReleaseLabel } from "@/lib/releases"

import * as Artifacts from "@/components/artifacts"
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
import DocumentTitle from "@/components/document-title"

const ArtifactStatusIcons: Record<ArtifactStatus, React.ReactNode> = {
  [ArtifactStatus.Waiting]: <CircleDashed className="size-3" />,
  [ArtifactStatus.Uploaded]: <CircleCheck className="size-3" />,
  [ArtifactStatus.Failed]: <CircleX className="size-3" />,
}

export default function ArtifactDetails() {
  const { id } = useParams({ from: "/$accountId/app/artifacts/$id" })
  const { data: artifact, isLoading, isFetching, isError } = useGetArtifact(id)
  const deleteArtifact = useRemoveArtifact(id)
  const downloadArtifact = useDownloadArtifact(id)

  const releaseId = artifact?.relationships.release?.data?.id || ""
  const { data: release } = useGetRelease(releaseId)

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

  const handleDeleteArtifact = () => {
    deleteArtifact.mutate(undefined, {
      onSuccess: async () => {
        toast({
          message: "已删除发行文件",
          variant: "success",
        })
        await back()
      },
    })
  }

  const isDownloadable =
    artifact?.attributes.status === ArtifactStatus.Uploaded &&
    release !== undefined &&
    release.attributes.status !== ReleaseStatus.Yanked

  const handleDownloadArtifact = async () => {
    try {
      await openDownloadUrl(() => downloadArtifact.mutateAsync())
    } catch (e) {
      toast({
        message: "下载发行文件失败",
        description: e instanceof Error ? e.message : undefined,
        variant: "error",
      })
    }
  }

  return (
    <section className="flex h-screen w-full">
      <DocumentTitle
        title={`发行文件 ${artifact?.attributes.filename || id}`}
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
                  发行文件
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {artifact ? (
                  <BreadcrumbPage>
                    {artifact.attributes.filename}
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
                {isDownloadable && (
                  <>
                    <DropdownMenuItem
                      disabled={downloadArtifact.isPending}
                      onClick={handleDownloadArtifact}
                      className="pb-2 text-base"
                    >
                      下载
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                <Can permission="artifact.update">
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
                <Can permission="artifact.delete">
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
              {isDownloadable && (
                <Button
                  variant="outline"
                  disabled={downloadArtifact.isPending}
                  onClick={handleDownloadArtifact}
                >
                  下载
                </Button>
              )}
              <Can permission="artifact.update">
                <Button
                  variant="outline"
                  disabled={isLoading}
                  onClick={() => toggleOpen("edit", true)}
                >
                  编辑
                </Button>
              </Can>
              <Can permission="artifact.delete">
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

        {artifact ? (
          <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
            <div className="px-4 py-6 md:px-10 md:py-8">
              <BackButton className="mb-8" />

              <div className="mb-2 flex flex-wrap gap-2">
                <TooltipBadge
                  icon={ArtifactStatusIcons[artifact.attributes.status]}
                  value={ArtifactStatusLabels[artifact.attributes.status]}
                  variant={ArtifactStatusVariants[artifact.attributes.status]}
                  tooltip={
                    ArtifactStatusDescriptions[artifact.attributes.status]
                  }
                  className="px-1 text-xs"
                />
              </div>
              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <h1 className="font-owners-wide text-2xl font-medium">
                  {artifact.attributes.filename}
                </h1>
                <Button
                  variant="clipboard"
                  size="clipboard"
                  onClick={() => copyToClipboard(artifact.id)}
                  className="w-fit pb-0.5"
                >
                  {artifact.id}
                  <Copy className="size-4 pt-0.5 md:size-3" />
                </Button>
              </div>
              <div className="mt-2 flex h-4 items-center text-sm text-content-subdued">
                <Tag className="mr-2 size-4 pt-0.5" />
                <span>版本</span>
                {release ? (
                  <GoToButton
                    path="/$accountId/app/releases/$id"
                    params={{
                      accountId: keygen.config.id,
                      id: release.id,
                    }}
                    label={getReleaseLabel(release)}
                    className="ml-3"
                  />
                ) : (
                  <Skeleton className="mt-1 ml-3 h-6 w-48" />
                )}
              </div>

              <div className="mt-6 space-y-6 md:mt-8">
                <CollapsibleCard title="属性">
                  <div className="md:grid md:grid-cols-2 md:gap-x-6 md:divide-x md:divide-dashed">
                    <div className="space-y-4 md:pr-3">
                      <Attribute.Field
                        label="文件类型"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="string"
                            value={artifact.attributes.filetype}
                            tooltip={ArtifactAttributeDescriptions.filetype}
                            emptyLabel="未设置"
                          />
                        }
                      />
                      <Attribute.Field
                        label="平台"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="string"
                            value={artifact.attributes.platform}
                            tooltip={ArtifactAttributeDescriptions.platform}
                            emptyLabel="未设置"
                          />
                        }
                      />
                      <Attribute.Field
                        label="签名"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="string"
                            value={artifact.attributes.signature}
                            tooltip={ArtifactAttributeDescriptions.signature}
                            emptyLabel="未设置"
                          />
                        }
                      />
                    </div>
                    <div className="mt-4 space-y-4 md:mt-0 md:pl-3">
                      <Attribute.Field
                        label="文件大小"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="bytes"
                            value={artifact.attributes.filesize}
                            tooltip={ArtifactAttributeDescriptions.filesize}
                          />
                        }
                      />
                      <Attribute.Field
                        label="架构"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="string"
                            value={artifact.attributes.arch}
                            tooltip={ArtifactAttributeDescriptions.arch}
                            emptyLabel="未设置"
                          />
                        }
                      />
                      <Attribute.Field
                        label="校验和"
                        variant="none"
                        value={
                          <Attribute.Value
                            type="string"
                            value={artifact.attributes.checksum}
                            tooltip={ArtifactAttributeDescriptions.checksum}
                            emptyLabel="未设置"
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
                          linkage={artifact.relationships.environment?.data}
                          emptyLabel="全局"
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="版本"
                      value={
                        <ResourceLink
                          linkage={artifact.relationships.release?.data}
                        />
                      }
                    />
                  </div>
                </CollapsibleCard>

                <CollapsibleCard title="元数据" contentClass="p-0">
                  <Metadata resource={artifact} />
                </CollapsibleCard>

                {isMobile && (
                  <CollapsibleCard title="基本信息" contentClass="space-y-2">
                    {artifact ? (
                      <>
                        <Property.Field
                          icon={SquarePlus}
                          label="创建时间"
                          type="date"
                          value={artifact.attributes.created}
                        />
                        <Property.Field
                          icon={SquarePen}
                          label="更新时间"
                          type="date"
                          value={artifact.attributes.updated}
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
                      filters={{ resource: { type: "artifact", id } }}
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
                {artifact ? (
                  <>
                    <Property.Section title="基本信息">
                      <Property.Field
                        icon={SquarePlus}
                        label="创建时间"
                        type="date"
                        value={artifact.attributes.created}
                      />
                      <Property.Field
                        icon={SquarePen}
                        label="更新时间"
                        type="date"
                        value={artifact.attributes.updated}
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
                    filters={{ resource: { type: "artifact", id } }}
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

      <Artifacts.Form.Edit
        open={open.edit}
        onOpenChange={(value) => toggleOpen("edit", value)}
      />

      <ConfirmationModal
        title={`删除 ${artifact?.attributes.filename}`}
        description="确定删除此发行文件吗？此操作无法撤销。"
        open={open.delete}
        disabled={deleteArtifact.isPending}
        onClose={() => toggleOpen("delete", false)}
        onConfirm={handleDeleteArtifact}
        label="删除"
        variant="destructive"
        confirmText="delete artifact"
      />

      {artifact && (
        <Artifacts.Dialog.Advanced
          id={artifact.id}
          open={open.attributes}
          onOpenChange={() => toggleOpen("attributes", false)}
        />
      )}
    </section>
  )
}

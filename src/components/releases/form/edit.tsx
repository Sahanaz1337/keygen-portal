import { useCallback, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useParams } from "@tanstack/react-router"

import { recordToMetadataPairs } from "@/schemas/metadata"

import { Separator } from "@/components/ui/separator"

import * as Schemas from "@/schemas"
import { ReleaseChannel } from "@/types/releases"

import {
  useGetRelease,
  useUpdateRelease,
  useListReleaseConstraints,
  useAttachReleaseConstraints,
  useDetachReleaseConstraints,
  useChangeReleasePackage,
} from "@/queries/releases"

import { toast } from "@/lib/toast"

import * as Forms from "@/components/forms"
import * as Releases from "@/components/releases"
import GitHubReleaseLookup from "@/components/releases/github-release-lookup"
import {
  readGitHubReleaseMetadata,
  type fetchGitHubRelease,
} from "@/lib/github-release"

interface EditReleaseFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function EditReleaseForm({
  open,
  onOpenChange,
}: EditReleaseFormProps) {
  const { id } = useParams({ from: "/$accountId/app/releases/$id" })
  const { data: release } = useGetRelease(id)
  const [github, setGitHub] = useState<Awaited<
    ReturnType<typeof fetchGitHubRelease>
  > | null>()
  const savedGitHub = readGitHubReleaseMetadata(release?.attributes.metadata)
  const { data: releaseConstraints = [] } = useListReleaseConstraints(
    release?.id ?? "",
  )

  const updateRelease = useUpdateRelease(release?.id ?? "")
  const attachConstraints = useAttachReleaseConstraints()
  const detachConstraints = useDetachReleaseConstraints()
  const changePackage = useChangeReleasePackage()

  const currentPackageId = release?.relationships.package?.data?.id ?? null

  const form = useForm<
    Schemas.Releases.UpdateFormValues,
    unknown,
    Schemas.Releases.UpdateValues
  >({
    resolver: zodResolver(Schemas.Releases.UpdateSchema),
    mode: "onChange",
    values: {
      name: release?.attributes.name ?? "",
      version: release?.attributes.version,
      tag: release?.attributes.tag ?? "",
      channel: release?.attributes.channel ?? ReleaseChannel.Stable,
      description: release?.attributes.description ?? "",
      backdated: release?.attributes.backdated ?? null,
      metadata: recordToMetadataPairs(release?.attributes.metadata),
      constraints: {
        attach: releaseConstraints
          .map((c) => c.relationships.entitlement?.data?.id ?? "")
          .filter(Boolean),
      },
      packageId: currentPackageId,
    },
  })

  const handleSubmit = useCallback(
    async (values: Schemas.Releases.UpdateValues) => {
      if (!release) return

      const currentEntitlementIds = releaseConstraints
        .map((c) => c.relationships.entitlement?.data?.id ?? "")
        .filter(Boolean)
      const selectedEntitlementIds = values.constraints?.attach ?? []

      const attachEntitlementIds = selectedEntitlementIds.filter(
        (id) => !currentEntitlementIds.includes(id),
      )
      const detachConstraintIds = releaseConstraints
        .filter(
          (c) =>
            !selectedEntitlementIds.includes(
              c.relationships.entitlement?.data?.id ?? "",
            ),
        )
        .map((c) => c.id)

      if (detachConstraintIds.length > 0)
        await detachConstraints.mutateAsync({
          releaseId: release.id,
          constraintIds: detachConstraintIds,
        })
      if (attachEntitlementIds.length > 0)
        await attachConstraints.mutateAsync({
          releaseId: release.id,
          entitlementIds: attachEntitlementIds,
        })

      const selectedPackageId = values.packageId ?? null
      if (selectedPackageId !== currentPackageId)
        await changePackage.mutateAsync({
          releaseId: release.id,
          packageId: selectedPackageId,
        })

      if (github === undefined) {
        await updateRelease.mutateAsync(values)
      } else {
        const metadata = { ...values.metadata }
        if (github) {
          metadata.portalGitHubRepository = github.repository
          metadata.portalGitHubTag = github.tag
        } else {
          delete metadata.portalGitHubRepository
          delete metadata.portalGitHubTag
        }
        await updateRelease.mutateAsync({ ...values, metadata })
      }
      toast({ message: "已更新版本", variant: "success" })
    },
    [
      release,
      updateRelease,
      releaseConstraints,
      attachConstraints,
      detachConstraints,
      changePackage,
      currentPackageId,
      github,
    ],
  )

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) setGitHub(undefined)
          onOpenChange(next)
        }}
      >
        <Forms.Layout.Sheet
          title="编辑版本"
          onSubmit={handleSubmit}
          errorMessage="版本更新失败"
          isPending={
            updateRelease.isPending ||
            attachConstraints.isPending ||
            detachConstraints.isPending ||
            changePackage.isPending
          }
          submitLabel="更新"
          className="md:h-[74vh]!"
        >
          <Forms.Section.Columns title="属性">
            <Forms.Section.Column>
              <Releases.Form.Fields
                schema="edit"
                include={["name", "tag"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Column>
            <Forms.Section.Column>
              <Releases.Form.Fields
                schema="edit"
                include={["backdated"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Column>
          </Forms.Section.Columns>

          {release && (
            <Forms.Section.Card title="GitHub 发行（可选）">
              <div className="px-3 pb-3">
                <GitHubReleaseLookup
                  version={release.attributes.version}
                  initialRepository={
                    savedGitHub?.repository ??
                    import.meta.env.VITE_PORTAL_RELEASE_REPOSITORY
                  }
                  linked={github === undefined ? !!savedGitHub : !!github}
                  onLink={setGitHub}
                />
              </div>
            </Forms.Section.Card>
          )}
          <Separator className="my-8" />

          <Releases.Form.Fields
            schema="edit"
            include={["description"]}
            fieldVariant="stacking"
          />

          <Separator className="my-8" />

          <Forms.Section.Columns title="关联信息">
            <Forms.Section.Column>
              <Releases.Form.Fields
                schema="edit"
                include={["constraints.attach"]}
              />
            </Forms.Section.Column>
            <Forms.Section.Column>
              <Releases.Form.Fields
                schema="edit"
                include={["packageId"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Column>
          </Forms.Section.Columns>

          <Separator className="my-8" />

          <Releases.Form.Fields
            schema="edit"
            include={["metadata"]}
            fieldVariant="stacking"
          />
        </Forms.Layout.Sheet>
      </Forms.Container.Dialog>
    </Forms.Provider>
  )
}

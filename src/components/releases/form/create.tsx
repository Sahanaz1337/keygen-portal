import { useCallback, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import {
  Binary,
  Package,
  TestTube,
  PackageOpen,
  FlaskConical,
} from "lucide-react"

import * as Schemas from "@/schemas"
import { ReleaseChannel } from "@/types/releases"

import {
  useCreateRelease,
  useAttachReleaseConstraints,
  useChangeReleasePackage,
} from "@/queries/releases"
import { useResourceNavigate } from "@/hooks/use-resource-navigate"

import { settleRelationships } from "@/lib/relationships"

import * as Forms from "@/components/forms"
import * as Releases from "@/components/releases"
import DocumentationLink from "@/components/documentation-link"
import { BadgeGroup, BadgeGroupItem } from "@/components/badge-group"
import GitHubReleaseLookup from "@/components/releases/github-release-lookup"
import type { fetchGitHubRelease } from "@/lib/github-release"

interface CreateReleaseFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function CreateReleaseForm({
  open,
  onOpenChange,
}: CreateReleaseFormProps) {
  const form = useForm<
    Schemas.Releases.CreateFormValues,
    unknown,
    Schemas.Releases.CreateValues
  >({
    resolver: zodResolver(Schemas.Releases.CreateSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      version: "",
      tag: "",
      channel: ReleaseChannel.Stable,
      description: "",
      metadata: [],
      backdated: null,
      productId: "",
      constraints: { attach: [] },
      packageId: null,
    },
  })

  const createRelease = useCreateRelease()
  const attachConstraints = useAttachReleaseConstraints()
  const changePackage = useChangeReleasePackage()
  const navigateToResource = useResourceNavigate()
  const [github, setGitHub] = useState<Awaited<
    ReturnType<typeof fetchGitHubRelease>
  > | null>(null)
  const version = useWatch({ control: form.control, name: "version" })

  const selectedChannel = useWatch({
    control: form.control,
    name: "channel",
  })

  const handleSubmit = useCallback(
    async (values: Schemas.Releases.CreateValues) => {
      const release = await createRelease.mutateAsync(
        github && github.version === values.version
          ? {
              ...values,
              metadata: {
                ...values.metadata,
                portalGitHubRepository: github.repository,
                portalGitHubTag: github.tag,
              },
            }
          : values,
      )

      const entitlementIds = values.constraints?.attach ?? []
      const packageId = values.packageId

      await settleRelationships({
        message: "已创建版本",
        steps: [
          entitlementIds.length > 0 && {
            failure: "constraints could not be attached",
            run: () =>
              attachConstraints.mutateAsync({
                releaseId: release.id,
                entitlementIds,
              }),
          },
          packageId && {
            failure: "the package could not be assigned",
            run: () =>
              changePackage.mutateAsync({ releaseId: release.id, packageId }),
          },
        ],
      })

      await navigateToResource(release)
    },
    [
      createRelease,
      attachConstraints,
      changePackage,
      github,
      navigateToResource,
    ],
  )

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) setGitHub(null)
          onOpenChange(next)
        }}
      >
        <Forms.Layout.Wizard
          onBack={() => onOpenChange(false)}
          onSubmit={handleSubmit}
          isPending={
            createRelease.isPending ||
            attachConstraints.isPending ||
            changePackage.isPending
          }
          description={
            <BadgeGroup prefix="新建 Keygen 版本">
              {selectedChannel === ReleaseChannel.Stable ? (
                <BadgeGroupItem>
                  <Package />
                  稳定版
                </BadgeGroupItem>
              ) : selectedChannel === ReleaseChannel.Rc ? (
                <BadgeGroupItem>
                  <PackageOpen />
                  发行候选
                </BadgeGroupItem>
              ) : selectedChannel === ReleaseChannel.Beta ? (
                <BadgeGroupItem>
                  <FlaskConical />
                  Beta
                </BadgeGroupItem>
              ) : selectedChannel === ReleaseChannel.Alpha ? (
                <BadgeGroupItem>
                  <TestTube />
                  Alpha
                </BadgeGroupItem>
              ) : (
                <BadgeGroupItem>
                  <Binary />
                  Dev
                </BadgeGroupItem>
              )}
            </BadgeGroup>
          }
          errorMessage="版本创建失败"
          className="md:h-[52vh]!"
        >
          <Forms.Section.Step crumb="发行渠道" fields={["channel"]}>
            <Forms.Field.CardSelector title="发行渠道">
              <Releases.Form.Fields schema="create" include={["channel"]} />
            </Forms.Field.CardSelector>

            <DocumentationLink page="releases" />
          </Forms.Section.Step>

          <Forms.Section.Step
            crumb="版本属性"
            fields={["name", "productId", "version", "tag", "backdated"]}
          >
            <Forms.Field.Title>
              <Releases.Form.Fields
                schema="create"
                include={["name"]}
                titleVariant
                fieldVariant="stacking"
                autoFocus="name"
              />
            </Forms.Field.Title>

            <Forms.Section.Card title="版本属性">
              <Forms.Section.Columns>
                <Forms.Section.Column>
                  <Releases.Form.Fields
                    schema="create"
                    include={["productId"]}
                    fieldVariant="stacking"
                  />
                  <Releases.Form.Fields
                    schema="create"
                    include={["backdated"]}
                    fieldVariant="stacking"
                  />
                </Forms.Section.Column>
                <Forms.Section.Column>
                  <Releases.Form.Fields
                    schema="create"
                    include={["version", "tag"]}
                    fieldVariant="stacking"
                  />
                </Forms.Section.Column>
              </Forms.Section.Columns>
            </Forms.Section.Card>

            <Forms.Section.Card title="GitHub 发行（可选）">
              <div className="px-3 pb-3">
                <GitHubReleaseLookup
                  version={version ?? ""}
                  initialRepository={
                    github?.repository ??
                    import.meta.env.VITE_PORTAL_RELEASE_REPOSITORY
                  }
                  linked={!!github && github.version === version?.trim()}
                  onLink={setGitHub}
                />
              </div>
            </Forms.Section.Card>
            <DocumentationLink page="releases" />
          </Forms.Section.Step>

          <Forms.Section.Step
            crumb="关联信息"
            fields={["constraints.attach", "packageId"]}
          >
            <Forms.Section.Card title="关联信息">
              <Releases.Form.Fields
                schema="create"
                include={["constraints.attach"]}
              />

              <Releases.Form.Fields
                schema="create"
                include={["packageId"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Card>

            <DocumentationLink page="releases" />
          </Forms.Section.Step>

          <Forms.Section.Step
            crumb="附加设置"
            fields={["description", "metadata"]}
          >
            <Forms.Section.Card title="版本属性">
              <Releases.Form.Fields
                schema="create"
                include={["description"]}
                fieldVariant="stacking"
              />

              <Releases.Form.Fields
                schema="create"
                include={["metadata"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Card>

            <DocumentationLink page="releases" />
          </Forms.Section.Step>
        </Forms.Layout.Wizard>
      </Forms.Container.Dialog>
    </Forms.Provider>
  )
}

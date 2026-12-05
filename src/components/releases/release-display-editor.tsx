import { useState } from "react"
import { useMutation } from "@tanstack/react-query"

import PortalHelp from "@/components/portal-help"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  fetchGitHubRelease,
  githubReleaseLookupError,
  githubRepository,
  releaseDisplayKey,
  type ReleaseDisplayPreference,
} from "@/lib/github-release"
import { useUpdateCurrentUser } from "@/queries/users"

export default function ReleaseDisplayEditor({
  currentRepository,
  currentTag,
  pinned,
}: {
  currentRepository: string | null
  currentTag: string
  pinned: boolean
}) {
  const [open, setOpen] = useState(false)
  const [repository, setRepository] = useState("")
  const [version, setVersion] = useState("")
  const updateUser = useUpdateCurrentUser()
  const lookup = useMutation({
    mutationFn: ({
      repository,
      version,
    }: {
      repository: string
      version: string
    }) => fetchGitHubRelease(repository, version, AbortSignal.timeout(8_000)),
  })
  const busy = lookup.isPending || updateUser.isPending
  const repo = githubRepository(repository)

  function save(display: ReleaseDisplayPreference | null) {
    updateUser.mutate(
      (current) => ({
        metadata: {
          ...current.attributes.metadata,
          [releaseDisplayKey]: display,
        },
      }),
      { onSuccess: () => setOpen(false) },
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return
        if (next) {
          setRepository(currentRepository ?? "")
          setVersion(currentTag)
          lookup.reset()
          updateUser.reset()
        }
        setOpen(next)
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="outline">
          编辑发行显示
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>编辑 GitHub 发行显示</DialogTitle>
          <DialogDescription>
            将指定的公开发行固定显示在当前管理员账号的版本管理页。
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (busy || !repo || !version.trim()) return
            updateUser.reset()
            lookup.mutate(
              { repository: repo, version },
              {
                onSuccess: (release) =>
                  save({
                    repository: release.repository,
                    tag: release.tag,
                    observedAt: new Date().toISOString(),
                  }),
              },
            )
          }}
        >
          <fieldset className="space-y-3" disabled={busy}>
            <div>
              <div className="flex items-center gap-1">
                <label
                  htmlFor="release-display-repository"
                  className="text-sm font-medium"
                >
                  GitHub 仓库
                </label>
                <PortalHelp label="支持的发行链接">
                  支持「所有者/仓库」或 GitHub
                  仓库主页，以及该仓库已公开发布的版本号。同步时会校验发行并自动生成链接。
                </PortalHelp>
              </div>
              <Input
                id="release-display-repository"
                maxLength={160}
                placeholder="所有者/仓库"
                value={repository}
                onChange={(event) => setRepository(event.target.value)}
              />
            </div>
            <label className="grid gap-1.5 text-sm font-medium">
              版本号
              <Input
                maxLength={96}
                placeholder="例如 v0.9.1-beta.42"
                value={version}
                onChange={(event) => setVersion(event.target.value)}
              />
            </label>
          </fieldset>
          {lookup.isError && (
            <p role="alert" className="text-sm text-destructive">
              {githubReleaseLookupError(lookup.error)}
            </p>
          )}
          {updateUser.isError && (
            <p role="alert" className="text-sm text-destructive">
              保存失败，发行显示设置未更新。请重试。
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            {pinned && (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  lookup.reset()
                  save(null)
                }}
              >
                恢复自动跟随
              </Button>
            )}
            <DialogClose asChild>
              <Button type="button" variant="ghost" disabled={busy}>
                取消
              </Button>
            </DialogClose>
            <Button type="submit" disabled={busy || !repo || !version.trim()}>
              {lookup.isPending
                ? "正在验证…"
                : updateUser.isPending
                  ? "正在保存…"
                  : "保存并同步"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

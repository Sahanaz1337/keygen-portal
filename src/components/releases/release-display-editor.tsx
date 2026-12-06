import { useRef, useState } from "react"
import { useMutation } from "@tanstack/react-query"
import {
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Pencil,
  RefreshCw,
} from "lucide-react"

import PortalHelp from "@/components/portal-help"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import client from "@/keygen/client"
import {
  githubReleaseLink,
  githubReleaseLookupError,
  githubRepository,
  releaseDisplayKey,
  resolveReleaseDisplay,
  type ReleaseDisplayPreference,
} from "@/lib/github-release"
import { useUpdateCurrentUser } from "@/queries/users"

export default function ReleaseDisplayEditor({
  currentRepository,
  currentTag,
  monitoredRepository,
  pinned,
}: {
  currentRepository: string | null
  currentTag: string
  monitoredRepository: string | null
  pinned: boolean
}) {
  const [open, setOpen] = useState(false)
  const [repository, setRepository] = useState("")
  const [version, setVersion] = useState("")
  const menuTrigger = useRef<HTMLButtonElement>(null)
  const openingFromMenu = useRef(false)
  const updateUser = useUpdateCurrentUser()
  const lookup = useMutation({
    retry: false,
    mutationFn: (input: {
      repository: string
      version: string
      save: boolean
    }) =>
      resolveReleaseDisplay(
        input.repository,
        input.version,
        monitoredRepository,
        (signal) => client.readPortalOperations(signal),
      ),
  })
  const busy = lookup.isPending || updateUser.isPending
  const repo = githubRepository(repository)
  const ready = !!repo && !!version.trim() && !busy
  const preview = lookup.data
  const previewLink =
    preview &&
    githubReleaseLink(preview.display.repository, preview.display.tag)

  function resetFeedback() {
    lookup.reset()
    updateUser.reset()
  }

  function openEditor() {
    openingFromMenu.current = true
    setRepository(currentRepository ?? "")
    setVersion(currentTag)
    resetFeedback()
    setOpen(true)
  }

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

  function sync(persist: boolean) {
    if (!ready || !repo) return
    updateUser.reset()
    // Reuse a just-verified preview for the same fields. Field edits reset it.
    if (persist && preview && Date.now() - lookup.submittedAt < 60_000) {
      save(preview.display)
      return
    }
    lookup.mutate(
      { repository: repo, version, save: persist },
      {
        onSuccess: ({ display }) => {
          if (persist) save(display)
        },
      },
    )
  }

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button ref={menuTrigger} type="button" size="sm" variant="outline">
            发行选项 <ChevronDown className="size-4" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="min-w-40"
          onCloseAutoFocus={(event) => {
            if (openingFromMenu.current) event.preventDefault()
            openingFromMenu.current = false
          }}
        >
          <DropdownMenuItem onSelect={openEditor}>
            <Pencil />
            编辑发行显示
          </DropdownMenuItem>
          {currentRepository && (
            <DropdownMenuItem asChild>
              <a
                href={`https://github.com/${currentRepository}/releases`}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink />
                查看发行历史
              </a>
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!busy) setOpen(next)
        }}
      >
        <DialogContent
          className="gap-5 p-5 sm:p-6"
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            menuTrigger.current?.focus()
          }}
        >
          <DialogHeader className="gap-2 pr-7 text-left">
            <DialogTitle className="text-xl leading-snug text-content-loud">
              编辑 GitHub 发行显示
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-content-muted">
              为当前管理员账号选择版本管理页显示的公开发行。
            </DialogDescription>
          </DialogHeader>
          <form
            className="min-w-0 space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              sync(true)
            }}
          >
            <fieldset className="min-w-0 space-y-3" disabled={busy}>
              <div className="grid gap-1.5">
                <div className="flex min-h-7 items-center gap-1">
                  <label
                    htmlFor="release-display-repository"
                    className="text-sm font-semibold text-content-loud"
                  >
                    GitHub 仓库
                  </label>
                  <PortalHelp label="支持的发行链接">
                    可输入「所有者/仓库」或 GitHub
                    仓库主页。版本号必须对应已公开发布的发行，链接会自动获取。
                  </PortalHelp>
                </div>
                <Input
                  id="release-display-repository"
                  className="h-10"
                  maxLength={160}
                  placeholder="所有者/仓库"
                  value={repository}
                  onChange={(event) => {
                    setRepository(event.target.value)
                    resetFeedback()
                  }}
                />
              </div>
              <label className="grid gap-1.5 text-sm font-semibold text-content-loud">
                版本号
                <Input
                  className="h-10"
                  maxLength={96}
                  placeholder="例如 v0.9.1-beta.42"
                  value={version}
                  onChange={(event) => {
                    setVersion(event.target.value)
                    resetFeedback()
                  }}
                />
              </label>
            </fieldset>
            {lookup.isError && (
              <p
                role="alert"
                className="rounded-lg bg-background-2 px-3 py-2 text-sm text-destructive"
              >
                {githubReleaseLookupError(lookup.error)}
              </p>
            )}
            {updateUser.isError && (
              <p
                role="alert"
                className="rounded-lg bg-background-2 px-3 py-2 text-sm text-destructive"
              >
                保存失败，发行显示设置未更新。请重试。
              </p>
            )}
            {preview && previewLink && (
              <div
                role="status"
                className="flex min-w-0 items-start gap-2 rounded-lg border border-accent bg-background-2 px-3 py-2.5 text-sm"
              >
                <CheckCircle2
                  className="mt-0.5 size-4 shrink-0 text-content-loud"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <a
                    href={previewLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold wrap-anywhere text-content-loud hover:underline"
                  >
                    {preview.display.tag}
                    <ExternalLink
                      className="size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                  <p className="text-xs leading-relaxed text-content-muted">
                    {preview.source === "monitor"
                      ? "已通过后台发行监测确认"
                      : "已通过 GitHub 确认"}
                    。保存后应用到卡片。
                  </p>
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-accent pt-4">
              {pinned ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => {
                    resetFeedback()
                    save(null)
                  }}
                >
                  恢复自动跟随
                </Button>
              ) : (
                <DialogClose asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                  >
                    取消
                  </Button>
                </DialogClose>
              )}
              <div className="ml-auto flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!ready}
                  onClick={() => sync(false)}
                >
                  <RefreshCw
                    aria-hidden="true"
                    className={
                      lookup.isPending && !lookup.variables?.save
                        ? "motion-safe:animate-spin"
                        : undefined
                    }
                  />
                  {lookup.isPending && !lookup.variables?.save
                    ? "同步中…"
                    : "立即同步"}
                </Button>
                <Button type="submit" size="sm" disabled={!ready}>
                  {updateUser.isPending
                    ? "正在保存…"
                    : lookup.isPending && lookup.variables?.save
                      ? "正在同步…"
                      : "保存并同步"}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}

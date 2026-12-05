import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { ExternalLink } from "lucide-react"

import PortalHelp from "@/components/portal-help"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { fetchGitHubRelease, githubRepository } from "@/lib/github-release"

type Result = Awaited<ReturnType<typeof fetchGitHubRelease>>

export default function GitHubReleaseLookup({
  version,
  initialRepository = "",
  linked,
  onLink,
}: {
  version: string
  initialRepository?: string
  linked?: boolean
  onLink?: (result: Result | null) => void
}) {
  const [repo, setRepo] = useState(initialRepository)
  const lookup = useMutation({
    mutationFn: async ({
      repository,
      version,
    }: {
      repository: string
      version: string
    }) => {
      return fetchGitHubRelease(repository, version, AbortSignal.timeout(8_000))
    },
  })
  const normalized = githubRepository(repo)
  const sameInput =
    lookup.variables?.repository === normalized &&
    lookup.variables?.version === version.trim()
  const release = sameInput ? lookup.data : undefined
  const error = sameInput ? lookup.error?.message : undefined

  return (
    <div className="min-w-0 space-y-2">
      <div className="flex items-center gap-1">
        <label className="text-sm font-medium">
          GitHub 仓库
          <Input
            aria-label="GitHub 仓库"
            placeholder="所有者/仓库"
            value={repo}
            maxLength={160}
            disabled={lookup.isPending}
            onChange={(event) => setRepo(event.target.value)}
          />
        </label>
        <PortalHelp label="支持的发行链接">
          接受「所有者/仓库」或 GitHub 仓库主页。按版本号查询已发布的公开
          Release，也会尝试带或不带 v
          的标签。私有仓库、草稿和任意下载地址无法在这里同步。
        </PortalHelp>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!normalized || !version.trim() || lookup.isPending}
          onClick={() => {
            if (!normalized) return
            lookup.mutate(
              { repository: normalized, version: version.trim() },
              { onSuccess: (data) => onLink?.(data) },
            )
          }}
        >
          {lookup.isPending ? "正在同步…" : "立即同步"}
        </Button>
        {linked && onLink && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={lookup.isPending}
            onClick={() => {
              lookup.reset()
              onLink(null)
            }}
          >
            解除关联
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error === "not-found"
            ? "未找到这个版本的公开发行。"
            : error === "rate-limited"
              ? "GitHub 请求暂时受限，请稍后再试。"
              : "获取 GitHub 发行失败。"}
        </p>
      )}
      {release && (
        <div className="space-y-1 text-sm">
          <a
            href={release.link}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 wrap-anywhere hover:underline"
          >
            {release.tag}
            <ExternalLink className="size-3.5" />
          </a>
          {onLink && (
            <p role="status" className="text-xs text-content-muted">
              已取得发行链接，提交版本时保存关联。
            </p>
          )}
          {release.assets.length > 0 && (
            <details>
              <summary className="cursor-pointer">
                发行文件（{release.assets.length}）
              </summary>
              <ul className="space-y-1 py-2">
                {release.assets.map(({ name, url }) => (
                  <li key={url}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="wrap-anywhere hover:underline"
                    >
                      {name}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </div>
  )
}

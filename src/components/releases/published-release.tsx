import { ExternalLink } from "lucide-react"
import { useQuery } from "@tanstack/react-query"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { useEnvironment } from "@/hooks/use-environment"
import client from "@/keygen/client"
import config from "@/keygen/config"
import { useGetCurrentUser } from "@/queries/users"
import { UserRole } from "@/types/users"

const repository = import.meta.env.VITE_PORTAL_RELEASE_REPOSITORY?.trim()
const isConfigured = !!repository && /^[\w.-]+\/[\w.-]+$/.test(repository)

const observedRelease = z.object({
  release: z
    .object({
      tag: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._+-]{0,63}$/),
      observedAt: z.string().datetime(),
    })
    .nullable(),
})

export default function PublishedRelease() {
  const { code } = useEnvironment()
  const { data: user } = useGetCurrentUser()
  const enabled =
    isConfigured &&
    !config.isDemo &&
    !code &&
    user?.attributes.role === UserRole.Admin
  const query = useQuery({
    queryKey: ["observed-release", config.id, user?.id],
    queryFn: async ({ signal }) =>
      observedRelease.parse(await client.readPortalOperations(signal)).release,
    enabled,
    gcTime: 0,
    retry: false,
    refetchInterval: 60_000,
  })
  if (!enabled) return null

  const release = query.data
  const history = `https://github.com/${repository}/releases`

  return (
    <section
      aria-label="GitHub 发行"
      className="mx-2 my-2 shrink-0 rounded-xl border border-accent bg-background-1 px-4 py-3 md:mx-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-content-loud">
            GitHub 发行
          </h2>
          {release ? (
            <>
              <a
                href={`${history}/tag/${encodeURIComponent(release.tag)}`}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1.5 text-lg font-semibold text-content-loud hover:underline"
              >
                {release.tag}
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
              <p className="text-xs text-content-muted">
                监测时间{" "}
                <time dateTime={release.observedAt}>
                  {new Date(release.observedAt).toLocaleString("zh-CN")}
                </time>
                {query.isError && " · 本次刷新失败"}
              </p>
            </>
          ) : (
            <p role="status" className="mt-1 text-sm text-content-muted">
              {query.isPending
                ? "正在读取发行版本…"
                : query.isError
                  ? "获取发行版本失败。"
                  : "发行监测暂无记录。"}
            </p>
          )}
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href={history} target="_blank" rel="noreferrer">
            查看发行历史
          </a>
        </Button>
      </div>
    </section>
  )
}

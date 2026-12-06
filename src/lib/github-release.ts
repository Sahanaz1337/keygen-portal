import { z } from "zod"

const repositoryPattern =
  /^[a-z\d](?:[a-z\d-]{0,38})\/(?!\.{1,2}$)[a-z\d_.-]{1,100}$/i
const tagPattern = /^[a-z\d][a-z\d._+-]{0,95}$/i

export function githubRepository(input: string) {
  const value = input.trim()
  const match = /^https:\/\/github\.com\/([^?#]+)\/?$/i.exec(value)
  const repository = match ? match[1].replace(/\/$/, "") : value
  return repositoryPattern.test(repository) ? repository : null
}

export function githubReleaseLink(repository: string, tag: string) {
  if (!repositoryPattern.test(repository) || !tagPattern.test(tag)) return null
  return `https://github.com/${repository}/releases/tag/${encodeURIComponent(tag)}`
}

function candidateTags(version: string) {
  const value = version.trim()
  if (!tagPattern.test(value)) throw new Error("version")
  const alternative = value.startsWith("v") ? value.slice(1) : `v${value}`
  return [value, alternative].filter((tag) => tagPattern.test(tag))
}

export function githubReleaseLookupError(error: Error | null) {
  return error?.message === "not-found"
    ? "未找到这个版本的公开发行。"
    : error?.message === "rate-limited"
      ? "GitHub 请求暂时受限，请稍后再试。"
      : "获取 GitHub 发行失败。"
}

export const releaseDisplayKey = "portalReleaseDisplay"
const observationFields = z.object({
  tag: z.string().regex(tagPattern),
  observedAt: z.string().datetime(),
})
export const releaseDisplayPreference = observationFields
  .extend({ repository: z.string() })
  .refine(({ repository, tag }) => githubReleaseLink(repository, tag) !== null)

export type ReleaseDisplayPreference = z.infer<typeof releaseDisplayPreference>

export const observedRelease = z.object({
  release: observationFields.nullable(),
})

export async function resolveReleaseDisplay(
  repository: string,
  version: string,
  monitoredRepository: string | null,
  readObservation: (signal: AbortSignal) => Promise<unknown>,
) {
  if (!repositoryPattern.test(repository)) throw new Error("repository")
  const tags = candidateTags(version)
  if (monitoredRepository?.toLowerCase() === repository.toLowerCase()) {
    const observation = await readObservation(AbortSignal.timeout(3_500))
      .then((snapshot) => observedRelease.safeParse(snapshot))
      .catch(() => null)
    const release = observation?.success && observation.data.release
    if (release && tags.includes(release.tag)) {
      const age = Date.now() - Date.parse(release.observedAt)
      if (age >= -10_000 && age <= 30 * 60_000) {
        return {
          display: { repository, ...release },
          source: "monitor",
        } as const
      }
    }
  }
  const result = await fetchGitHubRelease(
    repository,
    version,
    AbortSignal.timeout(8_000),
  )
  return {
    display: {
      repository,
      tag: result.tag,
      observedAt: new Date().toISOString(),
    },
    source: "github",
  } as const
}

export function readGitHubReleaseMetadata(
  metadata: Record<string, unknown> | undefined,
) {
  const repository = metadata?.portalGitHubRepository
  const tag = metadata?.portalGitHubTag
  return typeof repository === "string" &&
    typeof tag === "string" &&
    githubReleaseLink(repository, tag)
    ? { repository, tag }
    : null
}

const responseShape = z.object({
  tag_name: z.string(),
  draft: z.literal(false),
  published_at: z.string().datetime(),
  html_url: z.string(),
  assets: z.array(
    z.object({
      name: z.string(),
      browser_download_url: z.string(),
    }),
  ),
})

export async function fetchGitHubRelease(
  repository: string,
  version: string,
  signal: AbortSignal,
) {
  if (!repositoryPattern.test(repository)) throw new Error("repository")
  const value = version.trim()
  for (const tag of candidateTags(value)) {
    const link = githubReleaseLink(repository, tag)
    if (!link) continue
    const endpoint = `https://api.github.com/repos/${repository}/releases/tags/${encodeURIComponent(tag)}`
    const response = await fetch(endpoint, {
      headers: { Accept: "application/vnd.github+json" },
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      signal,
    })
    if (response.status === 404) continue
    if (response.status === 403 || response.status === 429)
      throw new Error("rate-limited")
    if (!response.ok) throw new Error("unavailable")
    const result = responseShape.parse(await response.json())
    if (
      result.tag_name !== tag ||
      result.html_url.toLowerCase() !== link.toLowerCase()
    ) {
      throw new Error("release-mismatch")
    }
    const assetBase = `https://github.com/${repository}/releases/download/${encodeURIComponent(tag)}/`
    return {
      repository,
      tag,
      link,
      version: value,
      assets: result.assets.flatMap(({ name, browser_download_url }) => {
        if (!name || name === "." || name === ".." || /[/\\]/.test(name))
          return []
        const url = assetBase + encodeURIComponent(name)
        return url.toLowerCase() === browser_download_url.toLowerCase()
          ? [{ name, url }]
          : []
      }),
    }
  }
  throw new Error("not-found")
}

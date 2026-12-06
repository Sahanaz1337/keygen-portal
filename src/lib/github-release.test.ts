import { afterEach, describe, expect, it, vi } from "vitest"

import {
  fetchGitHubRelease,
  githubReleaseLink,
  githubRepository,
  readGitHubReleaseMetadata,
  releaseDisplayPreference,
  resolveReleaseDisplay,
} from "./github-release"

const repository = "example/toolkit"
const tag = "v2.1.0-beta.4"
const base = "https://github.com/example/toolkit/releases"

afterEach(() => vi.unstubAllGlobals())

describe("public GitHub release links", () => {
  it("verifies the exact monitored release without consuming GitHub quota", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 403 }))
    vi.stubGlobal("fetch", fetch)
    const observedAt = new Date().toISOString()
    const read = vi.fn().mockResolvedValue({ release: { tag, observedAt } })
    await expect(
      resolveReleaseDisplay(
        repository,
        tag.slice(1),
        repository.toUpperCase(),
        read,
      ),
    ).resolves.toEqual({
      display: { repository, tag, observedAt },
      source: "monitor",
    })
    expect(fetch).not.toHaveBeenCalled()
  })

  it("consults GitHub for a different version, repository, or expired observation", async () => {
    const fetch = vi
      .fn()
      .mockImplementation(() => new Response(null, { status: 429 }))
    vi.stubGlobal("fetch", fetch)
    const fresh = vi
      .fn()
      .mockResolvedValue({
        release: { tag, observedAt: new Date().toISOString() },
      })
    const stale = vi
      .fn()
      .mockResolvedValue({
        release: { tag, observedAt: "2020-01-01T00:00:00Z" },
      })

    await expect(
      resolveReleaseDisplay(repository, "v9.0.0", repository, fresh),
    ).rejects.toThrow("rate-limited")
    await expect(
      resolveReleaseDisplay(repository, tag, "example/other", fresh),
    ).rejects.toThrow("rate-limited")
    await expect(
      resolveReleaseDisplay(repository, tag, repository, stale),
    ).rejects.toThrow("rate-limited")
    expect(fresh).toHaveBeenCalledTimes(1)
    expect(fetch).toHaveBeenCalledTimes(3)
  })

  it("restores only valid account-level display preferences", () => {
    const saved = { repository, tag, observedAt: "2026-12-01T01:02:03Z" }
    expect(releaseDisplayPreference.parse(saved)).toEqual(saved)
    expect(
      releaseDisplayPreference.safeParse({
        ...saved,
        repository: "evil.invalid/a",
      }).success,
    ).toBe(false)
    expect(
      releaseDisplayPreference.safeParse({ ...saved, tag: "../escape" })
        .success,
    ).toBe(false)
    expect(releaseDisplayPreference.safeParse(null).success).toBe(false)
  })

  it("accepts repository names and repository homepages", () => {
    expect(githubRepository(repository)).toBe(repository)
    expect(githubRepository(`https://github.com/${repository}/`)).toBe(
      repository,
    )
  })

  it.each([
    "https://example.net/example/toolkit",
    "https://github.com.evil.net/example/toolkit",
    "http://github.com/example/toolkit",
    "https://github.com/example/toolkit/releases",
    "https://github.com/example/toolkit?token=secret",
    "https://user@github.com/example/toolkit",
    "example/..",
    "example/toolkit%2fabc",
  ])("rejects invalid repository %s", (input) => {
    expect(githubRepository(input)).toBeNull()
  })

  it("validates persisted metadata again before producing a link", () => {
    expect(githubReleaseLink(repository, "../escape")).toBeNull()
    expect(
      readGitHubReleaseMetadata({
        portalGitHubRepository: repository,
        portalGitHubTag: tag,
      }),
    ).toEqual({ repository, tag })
    expect(
      readGitHubReleaseMetadata({
        portalGitHubRepository: "https://wrong.invalid",
        portalGitHubTag: tag,
      }),
    ).toBeNull()
  })

  it("resolves a prefixed prerelease and only shows assets under that release", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(
        Response.json({
          tag_name: tag,
          draft: false,
          published_at: "2026-12-01T01:02:03Z",
          html_url: `${base}/tag/${tag}`,
          assets: [
            {
              name: "setup.zip",
              browser_download_url: `${base}/download/${tag}/setup.zip`,
            },
            {
              name: "wrong.zip",
              browser_download_url: `${base}/download/v2.0.0/wrong.zip`,
            },
            {
              name: "bad.zip",
              browser_download_url: "https://downloads.example.net/bad.zip",
            },
          ],
        }),
      )
    vi.stubGlobal("fetch", fetch)
    const result = await fetchGitHubRelease(
      repository,
      tag.slice(1),
      new AbortController().signal,
    )
    expect(fetch).toHaveBeenLastCalledWith(
      `https://api.github.com/repos/${repository}/releases/tags/${tag}`,
      expect.objectContaining({ credentials: "omit", redirect: "error" }),
    )
    expect(result).toMatchObject({
      tag,
      assets: [{ name: "setup.zip", url: `${base}/download/${tag}/setup.zip` }],
    })
  })

  it("preserves the rate-limit error without retrying other tags", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 429 }))
    vi.stubGlobal("fetch", fetch)
    await expect(
      fetchGitHubRelease(repository, tag, new AbortController().signal),
    ).rejects.toThrow("rate-limited")
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it("rejects a returned release for a different tag", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          tag_name: "v2.2.0",
          draft: false,
          published_at: "2026-12-01T01:02:03Z",
          html_url: `${base}/tag/v2.2.0`,
          assets: [],
        }),
      ),
    )
    await expect(
      fetchGitHubRelease(repository, tag, new AbortController().signal),
    ).rejects.toThrow("release-mismatch")
  })
})

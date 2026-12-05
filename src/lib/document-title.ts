import { portalLabel } from "@/lib/portal-labels"

export const APP_NAME = "Sahanaz 授权管理"

// formats a browser tab title with the app name
// e.g. "卡密 | Sahanaz 授权管理"
export function documentTitle(title?: string | null): string {
  return title ? `${portalLabel(title)} | ${APP_NAME}` : APP_NAME
}

// sets the document title in a component's head meta tags
// e.g. { meta: [{ title: "卡密 | Sahanaz 授权管理" }] }
export function titleHead(title: string) {
  return () => ({ meta: [{ title: documentTitle(title) }] })
}

// extracts the page title from a tab/document title
// e.g. "卡密 | Sahanaz 授权管理" to "License"
export function pageTitle(title: string): string | null {
  if (title === APP_NAME) return null
  const suffix = ` | ${APP_NAME}`
  return title.endsWith(suffix) ? title.slice(0, -suffix.length) : title
}

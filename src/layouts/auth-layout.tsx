import { useEffect } from "react"
import {
  Outlet,
  useMatches,
  useNavigate,
  useSearch,
} from "@tanstack/react-router"

import { Toaster } from "@/components/ui/sonner"

import { KeyRound } from "lucide-react"
import ThemeControl from "@/components/theme-control"

import * as keygen from "@/keygen"

import { useSession } from "@/hooks/use-session"

import { redirectTarget } from "@/lib/auth"

import * as Loading from "@/components/loading"
import BackButton from "@/components/back-button"

export default function AuthLayout() {
  const navigate = useNavigate()
  const { user } = useSession()
  const matches = useMatches()
  const redirect = useSearch({
    strict: false,
    select: (search) => search.redirect,
  })

  // Redirect already-authenticated users
  useEffect(() => {
    if (!user) return
    if (redirect) {
      void navigate({ ...redirectTarget(redirect), replace: true })
      return
    }
    void navigate({
      to: "/$accountId/app",
      params: { accountId: keygen.client.currentAccount ?? keygen.config.id },
      replace: true,
    })
  }, [user, redirect, navigate])

  // NB(cazden) Loading state to eliminate jarring UI transitions during redirects, e.g.
  //            if user navs to login page but has a valid session, they're redirected to
  //            app dashboard, and without this check they'd briefly see the login page.
  if (user) {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <Loading.Dots />
      </div>
    )
  }

  const currentRoute = matches[matches.length - 1] as { routeId: string }

  const label = (() => {
    if (currentRoute.routeId === "/$accountId/auth/forgot") return "返回登录"
    return ""
  })()

  return (
    <div className="portal-auth">
      <Toaster />
      <header className="portal-auth-bar">
        <span className="portal-brand">
          <span className="portal-mark">
            <KeyRound aria-hidden="true" />
          </span>
          Sahanaz <span className="portal-brand-caption">授权管理</span>
        </span>
        <ThemeControl />
      </header>
      <main className="portal-auth-main">
        <div className="portal-auth-card">
          {label && <BackButton label={label} />}
          <Outlet />
        </div>
      </main>
    </div>
  )
}

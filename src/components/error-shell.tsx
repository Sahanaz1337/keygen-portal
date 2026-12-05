import type { ReactNode } from "react"
import { KeyRound } from "lucide-react"
import BackButton from "@/components/back-button"
import ThemeControl from "@/components/theme-control"

export default function ErrorShell({ children }: { children: ReactNode }) {
  return (
    <section className="portal-auth">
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
          <BackButton />
          {children}
        </div>
      </main>
    </section>
  )
}

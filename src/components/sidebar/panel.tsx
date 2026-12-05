import { useEffect, useState, type CSSProperties } from "react"
import { Link, useLocation, useMatchRoute } from "@tanstack/react-router"

import { cn } from "@/lib/utils"
import { UserRole } from "@/types/users"
import { useGetCurrentUser } from "@/queries/users"
import { VIEWS, ViewId, type View, type ViewRoute } from "@/lib/views"
import { Button } from "@/components/ui/button"
import {
  Sidebar as Rail,
  SidebarHeader as RailHeader,
  SidebarTrigger as RailTrigger,
  SidebarContent as RailContent,
  SidebarFooter as RailFooter,
  SidebarGroup as RailGroup,
  Sidebar,
  SidebarHeader,
  SidebarTrigger,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuAction,
  useSidebar,
} from "@/components/ui/sidebar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

import { User, Star, StarOff, GripVertical } from "lucide-react"

import * as keygen from "@/keygen"

import {
  favoriteKey,
  useFavorites,
  reorderFavorites,
  toggleFavoritePage,
  toggleFavoriteRoute,
} from "@/hooks/use-favorites"
import { useTheme } from "next-themes"
import { KeyRound } from "lucide-react"
import { portalLabel } from "@/lib/portal-labels"
import { useCloud } from "@/hooks/use-cloud"
import { useMobile } from "@/hooks/use-mobile"
import { useAppVersion } from "@/hooks/use-app-version"
import { usePermissions } from "@/hooks/use-permissions"
import { useEnvironment } from "@/hooks/use-environment"
import { useListReorder, reorderSubset } from "@/hooks/use-list-reorder"

import { DOCS_API_URL, GITHUB_URL } from "@/lib/url"

import { useLogout } from "@/queries/auth"

import * as Palette from "@/components/palette"
import * as SidebarNotice from "./notice"
import Combobox from "./combobox"

function useActiveView(): View {
  const matchRoute = useMatchRoute()
  const accountId = keygen.config.id

  for (const view of VIEWS) {
    if (
      view.routes.some((o) =>
        matchRoute({ to: o.to, params: { accountId }, fuzzy: true }),
      )
    ) {
      return view
    }
  }

  return VIEWS.find((view) => view.id === ViewId.Home)!
}

function useVisibleViews(): View[] {
  const { canAll } = usePermissions()
  const { data: me } = useGetCurrentUser()
  const { code } = useEnvironment()

  const isRouteVisible = (route: ViewRoute): boolean => {
    if (route.adminOnly && me?.attributes.role !== UserRole.Admin) return false
    if (route.ee && keygen.config.isCE) return false
    if (route.globalOnly && code != null) return false
    return route.requires == null || canAll(route.requires)
  }

  const filtered = VIEWS.map((view) => ({
    ...view,
    routes: view.routes.filter(isRouteVisible),
  }))

  return filtered.filter((view) => {
    if (view.id === ViewId.Home) return true
    const original = VIEWS.find((v) => v.id === view.id)!
    if (original.routes.length === 0) return true
    return view.routes.length > 0
  })
}

function FavoriteReorderItem({
  onRemove,
  handleProps,
  children,
}: {
  onRemove: () => void
  handleProps: React.ComponentProps<typeof SidebarMenuAction>
  children: React.ReactElement
}) {
  return (
    <SidebarMenuItem data-reorder-item>
      <SidebarMenuButton asChild>{children}</SidebarMenuButton>
      <SidebarMenuAction
        showOnHover
        className="right-6 cursor-grab touch-none active:cursor-grabbing"
        {...handleProps}
      >
        <GripVertical />
      </SidebarMenuAction>
      <SidebarMenuAction showOnHover onClick={onRemove}>
        <StarOff />
      </SidebarMenuAction>
    </SidebarMenuItem>
  )
}

function RailTooltip({
  label,
  children,
}: {
  label: string
  children: React.ReactElement
}) {
  const isMobile = useMobile()

  if (isMobile) return children

  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right" className="ml-1">
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

export default function SidebarPanel(): React.ReactElement {
  const activeView = useActiveView()
  const visibleViews = useVisibleViews()
  const [selectedView, setSelectedView] = useState(activeView)
  const [prevActiveId, setPrevActiveId] = useState(activeView.id)

  // follow route when nav jumps into a different view section
  if (activeView.id !== prevActiveId) {
    setPrevActiveId(activeView.id)
    setSelectedView(activeView)
  }

  const { can } = usePermissions()
  const accountId = keygen.config.id
  const {
    open: desktopOpen,
    setOpen: setDesktopOpen,
    openMobile,
    setOpenMobile,
    isMobile,
  } = useSidebar()
  const open = isMobile ? openMobile : desktopOpen
  const setOpen = isMobile ? setOpenMobile : setDesktopOpen
  const [paletteOpen, setPaletteOpen] = useState(false)
  const allFavorites = useFavorites()

  const { isCloud } = useCloud()
  const { theme, setTheme } = useTheme()
  const { hasUpdate, reload } = useAppVersion()

  const logout = useLogout()

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setPaletteOpen((prev) => !prev)
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [])

  const currentView =
    visibleViews.find((v) => v.id === selectedView.id) ?? visibleViews[0]

  const visibleRoutes = isCloud
    ? (currentView?.routes ?? [])
    : (currentView?.routes ?? []).filter(
        (r) => r.to !== "/$accountId/app/billing",
      )

  const allVisibleRoutes = visibleViews.flatMap((view) =>
    view.routes.filter(
      (route) => isCloud || route.to !== "/$accountId/app/billing",
    ),
  )
  const favorites = allFavorites.filter((favorite) =>
    favorite.kind === "route"
      ? allVisibleRoutes.some((route) => route.to === favorite.to)
      : favorite.accountId === accountId &&
        (!keygen.config.isCE ||
          !/\/app\/(?:event-logs|request-logs|permissions)(?:[/?#]|$)/.test(
            favorite.path,
          )),
  )
  const hasFavorites = favorites.length > 0

  const pathname = useLocation({ select: (location) => location.pathname })
  const matchRoute = useMatchRoute()
  const isCurrentPageFavorited = favorites.some(
    (favorite) => favorite.kind === "page" && favorite.path === pathname,
  )
  const selectedRouteIndex = visibleRoutes.findIndex((route) =>
    matchRoute({
      to: route.to,
      params: { accountId },
      pending: true,
      fuzzy: !isCurrentPageFavorited,
    }),
  )
  const activeRouteIndex = visibleRoutes.findIndex((route) =>
    matchRoute({
      to: route.to,
      params: { accountId },
      fuzzy: !isCurrentPageFavorited,
    }),
  )
  const highlightedRouteIndex =
    selectedRouteIndex < 0 ? activeRouteIndex : selectedRouteIndex

  const favoritesReorder = useListReorder((from, to) =>
    reorderFavorites(reorderSubset(allFavorites, favorites, from, to)),
  )

  return (
    <div
      className={cn(
        "flex h-full",
        isMobile && "absolute inset-y-0 left-0 z-50 max-w-[calc(100%-1rem)]",
        isMobile && !open && "pointer-events-none",
      )}
    >
      {/* Rail Sidebar */}
      <Rail
        collapsible={"none"}
        inert={isMobile && !open}
        className={cn(
          "dark border-r bg-background transition-all duration-200",
          isMobile && !open ? "w-0" : isMobile && open ? "w-16" : "w-16",
        )}
      >
        <RailHeader className="flex flex-col items-center justify-center space-y-4 pt-6 pb-0">
          <span className="portal-mark" role="img" aria-label="Sahanaz">
            <KeyRound aria-hidden="true" />
          </span>
          <div
            className={cn(
              "overflow-hidden transition-all duration-200",
              open
                ? "pointer-events-none opacity-0"
                : "pointer-events-auto opacity-100 delay-100",
            )}
          >
            {!isMobile && <RailTrigger variant="rail" size="rail" />}
          </div>
        </RailHeader>

        <RailContent
          className={cn(
            "overflow-x-hidden border-t border-b border-accent md:border-none md:transition-transform md:duration-200",
            open ? "md:-translate-y-14 md:delay-100" : "md:translate-y-0",
          )}
        >
          <RailGroup className="flex flex-col items-center">
            {visibleViews.map((view) => (
              <RailTooltip key={view.id} label={portalLabel(view.label)}>
                <Button
                  variant="rail"
                  size="rail"
                  aria-label={portalLabel(view.label)}
                  aria-pressed={currentView?.id === view.id}
                  className={cn(
                    currentView?.id === view.id && "bg-background-3",
                  )}
                  onClick={() => {
                    setSelectedView(view)
                    setOpen(true)
                  }}
                >
                  <view.icon
                    className={cn(
                      "size-6 md:size-5",
                      currentView?.id === view.id
                        ? "text-content-loud"
                        : "group-hover:text-primary",
                    )}
                  />
                </Button>
              </RailTooltip>
            ))}
          </RailGroup>
        </RailContent>

        <RailFooter className="flex flex-col items-center">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              {open && (
                <Button variant="rail" size="rail">
                  <User className="size-6 group-hover:text-primary md:size-5" />
                </Button>
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent className="ml-8 w-56">
              <DropdownMenuLabel>我的账户</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                {isCloud && can("account.billing.read") && (
                  <DropdownMenuItem asChild>
                    <Link
                      to="/$accountId/app/billing"
                      params={{ accountId: keygen.config.id }}
                    >
                      账单
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild>
                  <Link
                    to="/$accountId/app/general"
                    params={{ accountId: keygen.config.id }}
                  >
                    设置
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>主题</DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    <DropdownMenuRadioGroup
                      value={theme}
                      onValueChange={setTheme}
                    >
                      <DropdownMenuRadioItem value="light">
                        浅色
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="dark">
                        深色
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="system">
                        跟随系统
                      </DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <a href={GITHUB_URL} target="_blank" rel="noreferrer">
                  GitHub
                </a>
              </DropdownMenuItem>
              {keygen.config.supportEmail && (
                <DropdownMenuItem asChild>
                  <a href={`mailto:${keygen.config.supportEmail}`}>支持</a>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem asChild>
                <a href={DOCS_API_URL} target="_blank" rel="noreferrer">
                  API
                </a>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => logout.mutate()}>
                退出登录
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </RailFooter>
      </Rail>

      {/* Content Sidebar */}
      <Sidebar
        collapsible="none"
        variant="sidebar"
        side="left"
        inert={!open}
        className={cn(
          "z-10 flex h-full flex-col overflow-hidden bg-background-1 transition-all duration-200 dark:bg-background",
          open ? "w-60 min-w-0 border-r" : "w-0",
        )}
      >
        <SidebarHeader className="flex flex-col items-center justify-center border-b">
          <SidebarGroup className="flex-row justify-between px-1">
            <Combobox />
            <SidebarTrigger variant="rail" size="rail" className="size-8!" />
          </SidebarGroup>
          <SidebarGroup className="flex-row justify-between px-1 pt-0 pb-2">
            <div className="flex w-full gap-2">
              <Button
                onClick={() => setPaletteOpen(true)}
                variant="command"
                size="command"
                className={cn(
                  "flex w-full items-center",
                  isMobile
                    ? "justify-start gap-2 text-left"
                    : "justify-between",
                )}
              >
                {isMobile && <span className="text-lg">⌘</span>}
                搜索与快捷操作
                {!isMobile && (
                  <kbd className="rounded-[3px] border-t border-content-subdued bg-background-3 px-1 text-xs text-nowrap text-content-subdued">
                    ⌘ K
                  </kbd>
                )}
              </Button>
            </div>
            <Palette.Menu open={paletteOpen} onOpenChange={setPaletteOpen} />
          </SidebarGroup>
        </SidebarHeader>

        <SidebarContent className="portal-sidebar-nav gap-0 overflow-x-hidden overflow-y-auto">
          {currentView && (
            <SidebarGroup>
              <SidebarGroupLabel>
                {portalLabel(currentView.label)}
              </SidebarGroupLabel>
              <SidebarMenu
                key={currentView.id}
                className="portal-section-links"
                data-selected={highlightedRouteIndex >= 0}
                style={
                  {
                    "--portal-selected-row": Math.max(0, highlightedRouteIndex),
                  } as CSSProperties
                }
              >
                {visibleRoutes.map((route, index) => {
                  const isFavorite = allFavorites.some(
                    (favorite) =>
                      favorite.kind === "route" && favorite.to === route.to,
                  )

                  return (
                    <SidebarMenuItem key={route.to}>
                      <SidebarMenuButton asChild>
                        <Link
                          {...route}
                          params={{ accountId }}
                          onClick={() => {
                            if (isMobile) setOpen(false)
                          }}
                          preload="intent"
                          preloadDelay={60}
                          data-selected={index === highlightedRouteIndex}
                          activeOptions={{ exact: isCurrentPageFavorited }}
                        >
                          {portalLabel(route.label)}
                        </Link>
                      </SidebarMenuButton>
                      <SidebarMenuAction
                        showOnHover={!isFavorite}
                        onClick={() => toggleFavoriteRoute(route.to)}
                      >
                        <Star className={cn(isFavorite && "fill-current")} />
                      </SidebarMenuAction>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroup>
          )}
          {hasFavorites && (
            <SidebarGroup className="mt-2 pt-0">
              <SidebarMenu>
                <SidebarGroupLabel>收藏</SidebarGroupLabel>
                {favorites.map((favorite) => {
                  const { label, linkProps, onRemove } =
                    favorite.kind === "route"
                      ? (() => {
                          const route = allVisibleRoutes.find(
                            (r) => r.to === favorite.to,
                          )!
                          return {
                            label: route.label,
                            linkProps: {
                              ...route,
                              params: { accountId },
                              activeOptions: { exact: isCurrentPageFavorited },
                            },
                            onRemove: () => toggleFavoriteRoute(favorite.to),
                          }
                        })()
                      : {
                          label: favorite.label,
                          linkProps: { to: favorite.path },
                          onRemove: () => toggleFavoritePage(favorite),
                        }

                  return (
                    <FavoriteReorderItem
                      key={favoriteKey(favorite)}
                      handleProps={favoritesReorder.handleProps}
                      onRemove={onRemove}
                    >
                      <Link
                        {...linkProps}
                        onClick={() => {
                          if (isMobile) setOpen(false)
                        }}
                        preload="intent"
                        preloadDelay={60}
                        activeProps={{
                          className: "bg-background-2 text-content-loud",
                        }}
                      >
                        <span>{portalLabel(label)}</span>
                      </Link>
                    </FavoriteReorderItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroup>
          )}
        </SidebarContent>

        <SidebarFooter className="w-60 border-none p-4">
          <SidebarNotice.Onboarding
            fallback={
              hasUpdate ? <SidebarNotice.NewVersion onReload={reload} /> : null
            }
          />
        </SidebarFooter>
      </Sidebar>
    </div>
  )
}

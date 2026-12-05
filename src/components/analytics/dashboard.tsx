import { useState } from "react"

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

import { Activity, BarChart3, Grid3X3, Lock, Info } from "lucide-react"

import * as Skeletons from "@/components/skeletons"
import LockedOverlay from "@/components/locked-overlay"

import { useCloud } from "@/hooks/use-cloud"
import { useMobile } from "@/hooks/use-mobile"
import { useEdition } from "@/hooks/use-edition"
import { usePermissions } from "@/hooks/use-permissions"
import { useEnvironment } from "@/hooks/use-environment"

import { useGetAccount, useGetAccountPlan } from "@/queries/accounts"
import {
  useGauge,
  useRequestSpark,
  useValidationSpark,
} from "@/queries/analytics"

import {
  SparkRangeDays,
  REQUEST_METRICS,
  HeatmapRangeDays,
  useLazyVisibility,
  useAnalyticsRange,
  VALIDATION_METRICS,
  SPARK_RANGE_OPTIONS,
  LeaderboardRangeDays,
  HEATMAP_RANGE_OPTIONS,
  LEADERBOARD_RANGE_OPTIONS,
} from "@/lib/analytics"

import GaugeCard from "./gauge-card"
import CommunityAnalytics from "./community-analytics"
import EventCharts from "./event-charts"
import Leaderboards from "./leaderboards"
import SectionHeader from "./section-header"
import ActivityChart from "./activity-chart"
import LicenseExpirationHeatmap from "./license-expiration-heatmap"

const requestUsageFormatter = new Intl.NumberFormat()
const requestUsagePercentFormatter = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
  style: "percent",
})

function AnalyticsPermissionLockedOverlay() {
  return (
    <LockedOverlay
      className="min-h-[720px]"
      icon={<Lock className="size-4" />}
      title="需要统计权限"
      description="请联系管理员获取统计读取权限。"
    >
      <Skeletons.AnalyticsCharts.Dashboard static />
    </LockedOverlay>
  )
}

function RequestUsageSummary({
  count,
  limit,
}: {
  count: number
  limit?: number | null
}) {
  const { name: environmentName } = useEnvironment()

  const formattedCount = requestUsageFormatter.format(count)
  const hasLimit = limit != null && limit > 0
  const formattedLimit = hasLimit ? requestUsageFormatter.format(limit) : null
  const formattedPercent = hasLimit
    ? requestUsagePercentFormatter.format(count / limit)
    : null

  return (
    <>
      <span className="flex items-center justify-end gap-1 text-xs leading-snug font-normal text-content-subdued">
        <span className="text-right">
          今日已发送{" "}
          <span className="font-semibold text-content-muted">
            {formattedCount}
          </span>{" "}
          次 API 请求
          {hasLimit && (
            <>
              ,{" "}
              <span className="font-semibold text-content-muted">
                {formattedPercent}
              </span>{" "}
              每日上限{" "}
              <span className="font-semibold text-content-muted">
                {formattedLimit}
              </span>
            </>
          )}
          .
        </span>
        <Tooltip>
          <TooltipTrigger asChild>
            <Info className="size-3 cursor-pointer" />
          </TooltipTrigger>
          <TooltipContent
            side="top"
            align="end"
            className="max-w-64 bg-background-4 text-pretty text-content-muted"
          >
            当前显示以下环境的活动数据。{" "}
            {environmentName != null ? (
              <span className="font-semibold">{environmentName}</span>
            ) : (
              "全局"
            )}{" "}
            环境。
            {hasLimit && "限额按全部环境合计。"}
          </TooltipContent>
        </Tooltip>
      </span>
    </>
  )
}

function AnalyticsContent({
  canUseGaugeSparks,
  canUseActivity,
  canUseEvents,
  canUseLeaderboards,
  requestDailyLimit,
}: {
  canUseGaugeSparks: boolean
  canUseActivity: boolean
  canUseEvents: boolean
  canUseLeaderboards: boolean
  requestDailyLimit?: number | null
}) {
  const isMobile = useMobile()
  const [heatmapRangeDays, setHeatmapRangeDays] =
    useState<HeatmapRangeDays>(365)
  const [activityRangeSelection, setActivityRangeSelection] =
    useState<SparkRangeDays | null>(null)
  const [eventRangeDays, setEventRangeDays] = useState<SparkRangeDays>(30)
  const [leaderboardRangeDays, setLeaderboardRangeDays] =
    useState<LeaderboardRangeDays>(30)
  const defaultActivityRangeDays: SparkRangeDays = isMobile ? 30 : 90
  const activityRangeDays = activityRangeSelection ?? defaultActivityRangeDays

  const heatmapVisibility = useLazyVisibility<HTMLElement>()
  const activityVisibility = useLazyVisibility<HTMLElement>()
  const eventVisibility = useLazyVisibility<HTMLElement>()
  const leaderboardVisibility = useLazyVisibility<HTMLElement>()

  const heatmapCanLoad = heatmapVisibility.hasEntered
  const activityCanLoad = canUseActivity && activityVisibility.hasEntered
  const eventCanLoad = canUseEvents && eventVisibility.hasEntered
  const leaderboardCanLoad =
    canUseLeaderboards && leaderboardVisibility.hasEntered

  const gaugeRange = useAnalyticsRange(30)
  const activityRange = useAnalyticsRange(activityRangeDays)
  const eventRange = useAnalyticsRange(eventRangeDays)
  const leaderboardRange = useAnalyticsRange(leaderboardRangeDays)
  const { data: requests = [], isLoading: requestsLoading } = useRequestSpark(
    activityRange,
    { enabled: activityCanLoad },
  )
  const { data: requestGauge = [], isLoading: requestGaugeLoading } = useGauge(
    "requests",
    { enabled: activityCanLoad },
  )
  const { data: validations = [], isLoading: validationsLoading } =
    useValidationSpark(activityRange, { enabled: activityCanLoad })
  const requestCountToday = requestGauge.reduce(
    (total, entry) => total + entry.count,
    0,
  )
  const showRequestUsage = activityCanLoad && !requestGaugeLoading
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <GaugeCard
          title="活跃授权用户"
          metric="alus"
          range={gaugeRange}
          enabled
          sparkEnabled={canUseGaugeSparks}
          tooltip="过去 90 天内有活动的授权用户，按卡密或用户识别。"
        />
        <GaugeCard
          title="用户"
          metric="users"
          range={gaugeRange}
          enabled
          sparkEnabled={canUseGaugeSparks}
        />
        <GaugeCard
          title="卡密"
          metric="licenses"
          range={gaugeRange}
          enabled
          sparkEnabled={canUseGaugeSparks}
        />
        <GaugeCard
          title="设备"
          metric="machines"
          range={gaugeRange}
          enabled
          sparkEnabled={canUseGaugeSparks}
        />
      </div>

      <section ref={heatmapVisibility.ref} className="space-y-3">
        <SectionHeader
          title="到期热力图"
          icon={Grid3X3}
          rangeDays={heatmapRangeDays}
          options={HEATMAP_RANGE_OPTIONS}
          onRangeChange={setHeatmapRangeDays}
        />
        <LicenseExpirationHeatmap
          enabled={heatmapCanLoad}
          rangeDays={heatmapRangeDays}
        />
      </section>

      <div className="relative">
        <div className="space-y-6">
          {canUseActivity && (
            <section ref={activityVisibility.ref} className="space-y-3">
              <SectionHeader
                title="请求与验证"
                icon={Activity}
                rangeDays={activityRangeDays}
                options={SPARK_RANGE_OPTIONS}
                onRangeChange={setActivityRangeSelection}
              />

              <div className="grid gap-4 xl:grid-cols-2">
                <ActivityChart
                  title="请求"
                  data={requests}
                  expectedMetrics={REQUEST_METRICS}
                  range={activityRange}
                  isLoading={!activityCanLoad || requestsLoading}
                  action={
                    showRequestUsage ? (
                      <RequestUsageSummary
                        count={requestCountToday}
                        limit={requestDailyLimit}
                      />
                    ) : null
                  }
                  actionClassName="row-span-1 max-w-[min(30rem,58vw)] self-center"
                />
                <ActivityChart
                  title="验证"
                  data={validations}
                  expectedMetrics={VALIDATION_METRICS}
                  range={activityRange}
                  isLoading={!activityCanLoad || validationsLoading}
                />
              </div>
            </section>
          )}

          {canUseEvents && (
            <section ref={eventVisibility.ref} className="space-y-3">
              <SectionHeader
                title="事件"
                icon={Activity}
                rangeDays={eventRangeDays}
                options={SPARK_RANGE_OPTIONS}
                onRangeChange={setEventRangeDays}
              />

              <EventCharts range={eventRange} enabled={eventCanLoad} />
            </section>
          )}

          {canUseLeaderboards && (
            <section ref={leaderboardVisibility.ref} className="space-y-3">
              <SectionHeader
                title="统计排行"
                icon={BarChart3}
                rangeDays={leaderboardRangeDays}
                options={LEADERBOARD_RANGE_OPTIONS}
                onRangeChange={setLeaderboardRangeDays}
              />

              <Leaderboards
                range={leaderboardRange}
                enabled={leaderboardCanLoad}
              />
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { isCloud } = useCloud()
  const { isCE } = useEdition()
  const { can, isLoading: permissionsLoading } = usePermissions()
  const { data: account, isLoading: accountLoading } = useGetAccount()
  const planId = account?.relationships.plan?.data?.id
  const { data: plan, isLoading: planLoading } = useGetAccountPlan(
    isCloud ? planId : undefined,
  )

  const hasPermission = can("account.analytics.read")
  const isFreePlan =
    isCloud && (plan?.attributes.price == null || plan?.attributes.price === 0)
  const isLoading =
    permissionsLoading || accountLoading || (isCloud && planLoading)

  if (isLoading) {
    return <Skeletons.AnalyticsCharts.Dashboard />
  }

  if (!hasPermission) {
    return <AnalyticsPermissionLockedOverlay />
  }

  if (isCE) return <CommunityAnalytics />

  return (
    <AnalyticsContent
      canUseGaugeSparks={!isCE && !isFreePlan}
      canUseActivity={!isCE}
      canUseEvents={!isCE && !isFreePlan}
      canUseLeaderboards={!isCE && !isFreePlan}
      requestDailyLimit={isCloud ? plan?.attributes.maxReqs : null}
    />
  )
}

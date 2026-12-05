import {
  formatDate,
  type Duration,
  formatDuration,
  intervalToDuration,
  formatDistanceToNowStrict,
} from "date-fns"
import { zhCN } from "date-fns/locale"

// non-precise relative time format, e.g. "2 days ago" or "in 3 months"
export function formatRelativeTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return formatDistanceToNowStrict(date, { addSuffix: true, locale: zhCN })
}

// precise relative time format, e.g. "2 days, 3 hours ago" or "in 3 months, 2 days"
export function formatPreciseRelative(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  const now = new Date()
  const future = date.getTime() > now.getTime()
  const duration = intervalToDuration(
    future ? { start: now, end: date } : { start: date, end: now },
  )

  const units = [
    "years",
    "months",
    "days",
    "hours",
    "minutes",
    "seconds",
  ] as const
  const present = units.filter((unit) => duration[unit])
  const format: (keyof Duration)[] = present.length
    ? present.slice(0, 2)
    : ["seconds"]
  const body =
    formatDuration(duration, { format, delimiter: " ", locale: zhCN }) || "0 秒"

  return future ? `${body}后` : `${body}前`
}

export type ZonedTimestamp = {
  label: string
  date: string
  time: string
}

// formats an ISO timestamp as a date and time in a given time zone
// e.g. "January 1, 2023, 12:00:00 AM"
function formatZonedTimestamp(
  value: string,
  timeZone: string,
  label: string,
): ZonedTimestamp {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return {
      label,
      date: value,
      time: "",
    }
  }

  const parts = new Intl.DateTimeFormat("zh-CN", {
    timeZone,
    month: "numeric",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date)

  const valueFor = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? ""

  return {
    label,
    date: `${valueFor("year")}年${valueFor("month")}月${valueFor("day")}日`,
    time: [valueFor("hour"), valueFor("minute"), valueFor("second")].join(":"),
  }
}

// formats an ISO timestamp as a UTC date and time
// e.g. "January 1, 2023, 12:00:00 AM"
export function formatUtcTimestamp(value: string): ZonedTimestamp {
  return formatZonedTimestamp(value, "UTC", "UTC")
}

// local time zone abbreviation, e.g. "CST" or "EDT"
function localTimeZoneAbbreviation(date: Date): string {
  const parts = new Intl.DateTimeFormat("zh-CN", {
    timeZoneName: "short",
  }).formatToParts(date)

  return parts.find((part) => part.type === "timeZoneName")?.value ?? "本地时间"
}

// formats an ISO timestamp as a local date and time
// e.g. "January 1, 2023, 12:00:00 AM"
export function formatLocalTimestamp(value: string): ZonedTimestamp {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return {
      label: "本地时间",
      date: value,
      time: "",
    }
  }

  return formatZonedTimestamp(value, timeZone, localTimeZoneAbbreviation(date))
}

// utc date formatter, e.g. "01/01/2023"
const utcDateFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "UTC",
  month: "2-digit",
  day: "2-digit",
  year: "numeric",
})

// formats an ISO timestamp as a UTC date, e.g. "01/01/2023"
export function formatUtcDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return utcDateFormatter.format(date)
}

// returns end of day in UTC for the given ISO timestamp
export function endOfDayUtc(date: string): string {
  return `${date}T23:59:59.999Z`
}

export const DATE_FORMAT = "MM/dd/yyyy"

// formats a start/end ISO range as UTC dates, e.g. "01/01/2023 - 01/31/2023"
export function formatRange(
  start?: string | null,
  end?: string | null,
): string | null {
  if (!start || !end) return null

  return `${formatDate(new Date(start), DATE_FORMAT)} - ${formatDate(
    new Date(end),
    DATE_FORMAT,
  )}`
}

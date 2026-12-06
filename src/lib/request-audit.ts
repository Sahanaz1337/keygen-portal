import { z } from "zod"

const countSchema = z.object({
  label: z.string(),
  requests: z.number(),
  activations: z.number(),
  successfulActivations: z.number(),
  errors: z.number(),
  limited: z.number(),
})
export const statsSchema = z.object({
  today: z.array(countSchema),
  days: z.array(countSchema),
  statuses: z.array(z.object({ status: z.number(), total: z.number() })),
  ips: z.array(z.object({ ip: z.string(), total: z.number() })),
  sources: z.array(z.object({ source: z.string(), total: z.number() })),
  coverageSince: z.string(),
  updated: z.string(),
})
const formatDate = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
})
export function auditDate(value: string) {
  return formatDate.format(new Date(value))
}

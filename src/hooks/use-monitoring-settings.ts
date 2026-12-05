import { useState } from "react"
import { z } from "zod"

const schema = z.object({
  refresh: z
    .union([z.literal(0), z.literal(1), z.literal(2), z.literal(5)])
    .default(1),
  firstIngress: z.string().max(253).default(""),
  database: z.string().max(60).default(""),
  connectionAlert: z.number().int().min(0).max(100_000).default(0),
})

type Settings = z.infer<typeof schema>

export function useMonitoringSettings(
  scope: "bridge" | "postgres",
  identity: string,
) {
  const key = `portal-monitoring:${identity}:${scope}`
  const [settings, setSettings] = useState(() => {
    try {
      return schema.parse(JSON.parse(localStorage.getItem(key) ?? "{}"))
    } catch {
      return schema.parse({})
    }
  })
  const [storageError, setStorageError] = useState(false)

  function update(changes: Partial<Settings>) {
    const next = schema.parse({ ...settings, ...changes })
    setSettings(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }

  function setRefresh(value: string) {
    const result = schema.shape.refresh.safeParse(Number(value))
    if (result.success) update({ refresh: result.data })
  }

  return { settings, update, setRefresh, storageError }
}

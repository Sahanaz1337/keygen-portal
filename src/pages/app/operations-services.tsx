import { useState } from "react"
import { Link } from "@tanstack/react-router"
import { z } from "zod"

import Can from "@/components/can"
import CreateProductForm from "@/components/products/form/create"
import { Button } from "@/components/ui/button"
import config from "@/keygen/config"

export const bridgeProduct = z.object({
  id: z.string().uuid(),
  name: z.string(),
  code: z.string().nullable(),
  managed: z.boolean(),
  licenses: z.number().int().nonnegative(),
  defaultCoreAssets: z.number().int().nonnegative(),
  licensesWithCore: z.number().int().nonnegative(),
})

export const databaseHealth = z.object({
  name: z.string(),
  connections: z.number().int().nonnegative(),
  bytes: z.number().int().nonnegative(),
})

export const bridgeEndpoint = z.object({
  label: z.string(),
  host: z.string(),
})

const surface = "rounded-xl border border-accent bg-background-1 p-4"

export function BridgeOverview({
  products,
  ingress,
}: {
  products?: z.infer<typeof bridgeProduct>[]
  ingress?: z.infer<typeof bridgeEndpoint>[]
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <section className={surface}>
        <h2 className="font-semibold">主备入口</h2>
        {ingress?.length ? (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {ingress.map((endpoint) => (
              <div
                key={endpoint.host}
                className="min-w-0 rounded-lg bg-background-2 p-3"
              >
                <div className="text-sm font-medium">{endpoint.label}</div>
                <div className="text-sm wrap-anywhere text-content-muted">
                  {endpoint.host}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-content-muted">暂无入口配置数据。</p>
        )}
        {ingress?.length ? (
          <p className="mt-2 text-xs text-content-muted">
            入口代理会在上游故障时使用备用服务。实际处理请求的入口见请求日志。
          </p>
        ) : null}
      </section>
      <section className={surface}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Bridge 产品与卡密引用</h2>
          <Can permission="product.create">
            <Button
              size="sm"
              disabled={
                !products ||
                import.meta.env.VITE_PORTAL_BRIDGE_PRODUCTS !== "true"
              }
              onClick={() => setOpen(true)}
            >
              添加 Bridge 产品
            </Button>
          </Can>
          {open && (
            <CreateProductForm
              open={open}
              onOpenChange={setOpen}
              bridgeManagedDefault
            />
          )}
        </div>
        <p className="mt-2 text-xs text-content-muted">
          以 Keygen 产品编号关联授权记录。默认核心资产与已有卡密引用来自 Bridge
          数据库。
        </p>
        {products?.length ? (
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {products.map((item) => (
              <li
                key={item.id}
                className="min-w-0 rounded-lg bg-background-2 p-3 text-sm"
              >
                <Link
                  to="/$accountId/app/products/$id"
                  params={{ accountId: config.id, id: item.id }}
                  className="font-semibold underline-offset-2 hover:underline"
                >
                  {item.name}
                </Link>
                {item.code && (
                  <p className="text-xs wrap-anywhere text-content-muted">
                    {item.code}
                  </p>
                )}
                <p className="mt-1 text-xs text-content-muted">
                  {item.defaultCoreAssets > 0
                    ? "已配置默认核心资产"
                    : item.managed
                      ? "已登记，等待配置资产"
                      : "暂无默认核心资产"}
                </p>
                <dl className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-1">
                  <dt>默认核心资产</dt>
                  <dd className="tabular-nums">{item.defaultCoreAssets}</dd>
                  <dt>Keygen 卡密</dt>
                  <dd className="tabular-nums">{item.licenses}</dd>
                  <dt>有核心资产授权记录的卡密</dt>
                  <dd className="tabular-nums">{item.licensesWithCore}</dd>
                </dl>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-content-muted">
            {products ? "当前账户暂无产品。" : "暂时无法读取产品关联数据。"}
          </p>
        )}
      </section>
    </>
  )
}

export function PostgresOverview({
  databases,
}: {
  databases?: z.infer<typeof databaseHealth>[]
}) {
  return (
    <section className={surface}>
      <h2 className="font-semibold">PostgreSQL 数据库</h2>
      {databases?.length ? (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {databases.map((database) => (
            <li
              key={database.name}
              className="rounded-lg bg-background-2 p-3 text-sm"
            >
              <h3 className="mb-2 font-semibold">{database.name}</h3>
              <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-1">
                <dt>连接数</dt>
                <dd className="tabular-nums">{database.connections}</dd>
                <dt>数据库大小</dt>
                <dd className="tabular-nums">
                  {(database.bytes / 1024 ** 2).toFixed(1)} MiB
                </dd>
              </dl>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-content-muted">
          暂时无法读取数据库状态。
        </p>
      )}
    </section>
  )
}

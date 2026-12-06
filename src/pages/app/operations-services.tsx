import { useState } from "react"
import { Link } from "@tanstack/react-router"
import { z } from "zod"

import Can from "@/components/can"
import PortalHelp from "@/components/portal-help"
import CreateProductForm from "@/components/products/form/create"
import { Button } from "@/components/ui/button"
import config from "@/keygen/config"
import { toast } from "@/lib/toast"
import {
  bridgeProductMetadataKey,
  useBridgeProductAccess,
} from "@/queries/portal-operations"
import { useUpdateProduct } from "@/queries/products"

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

function RegisterBridgeProduct({ id, name }: { id: string; name: string }) {
  const update = useUpdateProduct(id)
  return (
    <Button
      size="sm"
      variant="outline"
      aria-label={`接入 Bridge：${name}`}
      disabled={update.isPending}
      onClick={() =>
        update.mutate(
          (current) => ({
            metadata: {
              ...current.attributes.metadata,
              [bridgeProductMetadataKey]: true,
            },
          }),
          {
            onSuccess: () =>
              toast({ message: "已接入 Bridge 总控", variant: "success" }),
            onError: () =>
              toast({
                message: "接入 Bridge 失败，请检查产品权限后重试",
                variant: "error",
              }),
          },
        )
      }
    >
      {update.isPending ? "正在接入" : "接入 Bridge"}
    </Button>
  )
}

export function BridgeOverview({
  section,
  products,
  ingress,
}: {
  section: "ingress" | "products"
  products?: z.infer<typeof bridgeProduct>[]
  ingress?: z.infer<typeof bridgeEndpoint>[]
}) {
  const [open, setOpen] = useState(false)
  const canCreate = useBridgeProductAccess(
    section === "products",
    "product.create",
  )
  const canRegister = useBridgeProductAccess(
    section === "products",
    "product.update",
  )
  const registered = products?.filter((item) => item.managed)
  const unregistered = products?.filter((item) => !item.managed)
  if (section === "ingress") {
    return (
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
    )
  }
  return (
    <div className="space-y-4">
      <section className={surface}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-1 font-semibold">
            已登记产品
            <PortalHelp label="Bridge 产品接入说明">
              可在新建或编辑 Keygen
              产品时选择登记。登记影响总控列表，默认资产和卡密权限以 Bridge
              服务端配置为准。
            </PortalHelp>
          </h2>
          <Can permission="product.create">
            <Button
              size="sm"
              disabled={!canCreate}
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
        {registered?.length ? (
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {registered.map((item) => (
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
                    : "已登记，等待配置资产"}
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
            {products
              ? "当前账户暂无已登记产品。"
              : "暂时无法读取产品关联数据。"}
          </p>
        )}
      </section>
      {unregistered && unregistered.length > 0 && (
        <section className={surface}>
          <h2 className="font-semibold">可登记的 Keygen 产品</h2>
          <ul className="mt-2 divide-y divide-accent">
            {unregistered.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-x-3 py-2 text-sm"
              >
                <Link
                  to="/$accountId/app/products/$id"
                  params={{ accountId: config.id, id: item.id }}
                  className="font-medium wrap-anywhere hover:underline"
                >
                  {item.name}
                </Link>
                <div className="flex flex-wrap items-center gap-2">
                  {item.defaultCoreAssets > 0 && (
                    <span className="text-xs text-content-muted">
                      已有 Bridge 默认资产
                    </span>
                  )}
                  {canRegister && (
                    <RegisterBridgeProduct id={item.id} name={item.name} />
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

export function PostgresOverview({
  databases,
  connectionAlert,
}: {
  databases?: z.infer<typeof databaseHealth>[]
  connectionAlert: number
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
              {connectionAlert > 0 &&
                database.connections >= connectionAlert && (
                  <p className="mt-2 text-sm text-destructive">
                    连接数已达到提醒阈值（{connectionAlert}）
                  </p>
                )}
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

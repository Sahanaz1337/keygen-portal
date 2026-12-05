import { useMemo, useState } from "react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent } from "@/components/ui/tabs"

import { useGetAccount } from "@/queries/accounts"

import {
  AccountKeyDescriptions,
  AccountAttributeDescriptions,
} from "@/types/accounts"

import * as Motion from "@/components/motion"
import * as Account from "@/components/account"
import * as Attribute from "@/components/attribute"
import * as Tokens from "@/components/tokens"
import Can from "@/components/can"
import PageHeader from "@/components/page-header"
import TabsSwitch from "@/components/tabs-switch"
import TooltipBadge from "@/components/tooltip-badge"
import ClipboardValue from "@/components/clipboard-value"

export default function DevelopersPage() {
  const { data: account, isLoading: accountLoading } = useGetAccount()

  const [editingSettings, setEditingSettings] = useState(false)

  return (
    <section className="flex h-screen flex-col">
      <PageHeader title="开发者" />

      <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col px-4 py-4 md:px-10 md:py-8">
          <div className="grid w-full max-w-5xl grid-cols-1 gap-x-16 gap-y-8 md:grid-cols-[1fr_2fr]">
            <div className="flex flex-col space-y-2">
              <h2 className="font-owners-wide text-lg text-content-loud">
                内部访问令牌
              </h2>
              <p className="font-owners-text text-sm text-content-muted">
                用于验证 Keygen API 集成的令牌。
              </p>
            </div>
            <Tokens.View.Internal />

            <div className="flex flex-col space-y-2">
              <h2 className="font-owners-wide text-lg text-content-loud">
                开发者设置
              </h2>
              <p className="font-owners-text text-sm text-content-muted">
                配置 API 版本与账户保护。
              </p>
            </div>
            <div className="overflow-hidden rounded border border-accent bg-background shadow-sm dark:border-none dark:bg-background-1">
              {accountLoading ? (
                <div className="space-y-4">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-3/4" />
                </div>
              ) : account ? (
                <Motion.Resize layoutKey={editingSettings ? "edit" : "view"}>
                  {editingSettings ? (
                    <Account.Form.Developer
                      title="编辑开发者设置"
                      onClose={() => setEditingSettings(false)}
                    />
                  ) : (
                    <div className="flex flex-col">
                      <Can permission="account.update">
                        <div className="flex items-center justify-end border-b border-accent bg-background-1 p-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingSettings(true)}
                            className="border-none bg-background-4 dark:bg-background-2"
                          >
                            编辑设置
                          </Button>
                        </div>
                      </Can>
                      <div className="flex flex-col gap-4 p-4">
                        <Attribute.Field
                          label="API 版本"
                          variant="none"
                          value={
                            <Attribute.Value
                              type="raw"
                              value={account.attributes.apiVersion}
                              tooltip={AccountAttributeDescriptions.apiVersion}
                            />
                          }
                        />
                        <Attribute.Field
                          label="受保护"
                          variant="none"
                          value={
                            <Attribute.Value
                              type="boolean"
                              value={account.attributes.protected}
                              tooltip={AccountAttributeDescriptions.protected}
                            />
                          }
                        />
                      </div>
                    </div>
                  )}
                </Motion.Resize>
              ) : (
                <span className="text-sm text-content-subdued">
                  无法访问开发者设置。请联系管理员检查权限或账户状态。
                </span>
              )}
            </div>

            <div className="flex flex-col space-y-2">
              <h2 className="font-owners-wide text-lg text-content-loud">
                公钥
              </h2>
              <div className="flex flex-col space-y-2 text-sm text-content-muted">
                <p>
                  公钥可用于验证卡密文件、签名卡密、Webhook 和 API
                  响应的签名。复制时请保留完整格式和换行，特别是 PEM 公钥。
                </p>
                <p>使用复制按钮复制完整公钥。</p>
              </div>
            </div>
            <div className="overflow-hidden rounded border border-accent bg-background shadow-sm dark:border-none dark:bg-background-1">
              <div className="p-4">
                {accountLoading ? (
                  <div className="space-y-4">
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-20 w-full" />
                  </div>
                ) : account?.meta?.keys ? (
                  <div className="space-y-6">
                    <Ed25519KeyField base64Value={account.meta.keys.ed25519} />
                    <Separator />
                    <EcdsaKeyField base64Value={account.meta.keys.ecdsa} />
                    <Separator />
                    <RsaKeyField base64Value={account.meta.keys.rsa2048} />
                  </div>
                ) : (
                  <span className="text-sm text-content-subdued">
                    无法访问公钥。请联系管理员检查权限或账户状态。
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </ScrollArea>
    </section>
  )
}

function Ed25519KeyField({ base64Value }: { base64Value: string }) {
  const hex = useMemo(() => {
    const isHex = /^[0-9a-f]{64}$/i
    if (isHex.test(base64Value)) return base64Value.toLowerCase()
    try {
      const decoded = atob(base64Value)
      if (isHex.test(decoded)) return decoded.toLowerCase()
      const bytes = Array.from(decoded, (byte) =>
        byte.charCodeAt(0).toString(16).padStart(2, "0"),
      ).join("")
      if (bytes.length === 64) return bytes
      const prefix = "302a300506032b6570032100"
      if (bytes.startsWith(prefix) && bytes.length === prefix.length + 64) {
        return bytes.slice(prefix.length)
      }
    } catch {
      return null
    }
    return null
  }, [base64Value])
  const base64 = /^[0-9a-f]{64}$/i.test(base64Value)
    ? btoa(base64Value)
    : base64Value

  return (
    <div className="space-y-2">
      <TooltipBadge
        value="Ed25519 验签公钥"
        tooltip={AccountKeyDescriptions.ed25519}
        variant="outline"
        className="border-none p-0 text-sm font-semibold text-content-loud"
      />
      <Tabs defaultValue="hex">
        <TabsSwitch
          options={[
            { value: "hex", label: "十六进制" },
            { value: "base64", label: "Base64" },
          ]}
          borderless
        />
        <TabsContent value="hex">
          {hex ? (
            <ClipboardValue value={hex} />
          ) : (
            <p className="py-2 text-sm text-content-muted">
              公钥格式无法识别。
            </p>
          )}
        </TabsContent>
        <TabsContent value="base64">
          <ClipboardValue value={base64} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function EcdsaKeyField({ base64Value }: { base64Value: string }) {
  const { pem, base64 } = useMemo(() => {
    const pemValue = atob(base64Value)
    return { pem: pemValue, base64: base64Value }
  }, [base64Value])

  return (
    <div className="space-y-2">
      <TooltipBadge
        value="ECDSA P-256 公钥"
        tooltip={AccountKeyDescriptions.ecdsa}
        variant="outline"
        className="border-none p-0 text-sm font-semibold text-content-loud"
      />
      <Tabs defaultValue="base64">
        <TabsSwitch
          options={[
            { value: "base64", label: "Base64 PEM" },
            { value: "pem", label: "PEM" },
          ]}
          borderless
        />
        <TabsContent value="base64">
          <ClipboardValue value={base64} />
        </TabsContent>
        <TabsContent value="pem">
          <ClipboardValue value={pem} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function RsaKeyField({ base64Value }: { base64Value: string }) {
  const { pem, base64 } = useMemo(() => {
    const pemValue = atob(base64Value)
    return { pem: pemValue, base64: base64Value }
  }, [base64Value])

  return (
    <div className="space-y-2">
      <TooltipBadge
        value="RSA 2048 位公钥"
        tooltip={AccountKeyDescriptions.rsa2048}
        variant="outline"
        className="border-none p-0 text-sm font-semibold text-content-loud"
      />
      <Tabs defaultValue="base64">
        <TabsSwitch
          options={[
            { value: "base64", label: "Base64 PEM" },
            { value: "pem", label: "PEM" },
          ]}
          borderless
        />
        <TabsContent value="base64">
          <ClipboardValue value={base64} />
        </TabsContent>
        <TabsContent value="pem">
          <ClipboardValue value={pem} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

import { useEffect, useState } from "react"
import { useTheme } from "next-themes"

import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { useGetAccount } from "@/queries/accounts"
import { useGetCurrentUser } from "@/queries/users"

import { useMobile } from "@/hooks/use-mobile"

import { UserAttributeDescriptions } from "@/types/users"
import { AccountAttributeDescriptions } from "@/types/accounts"

import { copyToClipboard } from "@/lib/clipboard"

import * as Users from "@/components/users"
import * as Motion from "@/components/motion"
import * as Account from "@/components/account"
import * as Attribute from "@/components/attribute"
import Can from "@/components/can"
import PageHeader from "@/components/page-header"
import ClipboardButton from "@/components/clipboard-button"

export default function General() {
  const isMobile = useMobile()

  const { data: account } = useGetAccount()
  const { data: user } = useGetCurrentUser()

  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const [editingAccount, setEditingAccount] = useState(false)
  const [editingProfile, setEditingProfile] = useState(false)

  return (
    <section className="flex h-screen flex-col">
      <PageHeader title="常规" />

      <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col px-4 py-4 md:px-10 md:py-8">
          <div className="grid w-full max-w-5xl grid-cols-1 gap-x-16 gap-y-8 md:grid-cols-[1fr_2fr]">
            <div className="flex flex-col space-y-2">
              <h2 className="font-owners-wide text-lg text-content-loud">
                账户
              </h2>
              <p className="font-owners-text text-sm text-content-muted">
                管理账户设置和资料。
              </p>
            </div>
            <div className="overflow-hidden rounded border border-accent bg-background shadow-sm dark:border-none dark:bg-background-1">
              {account && (
                <Motion.Resize layoutKey={editingAccount ? "edit" : "view"}>
                  {editingAccount ? (
                    <Account.Form.Edit
                      title="编辑账户"
                      onClose={() => setEditingAccount(false)}
                    />
                  ) : (
                    <div className="flex flex-col">
                      <Can permission="account.update">
                        <div className="flex items-center justify-end border-b border-accent bg-background-1 p-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingAccount(true)}
                            className="border-none bg-background-4 dark:bg-background-2"
                          >
                            编辑账户
                          </Button>
                        </div>
                      </Can>
                      <div className="flex flex-col gap-4 p-4">
                        <Attribute.Field
                          label="ID"
                          variant="none"
                          value={
                            <ClipboardButton
                              value={account.id}
                              truncate={isMobile}
                              onClick={() => copyToClipboard(account.id)}
                              className="w-fit text-sm"
                            />
                          }
                        />
                        <Attribute.Field
                          label="名称"
                          variant="none"
                          value={
                            <Attribute.Value
                              type="raw"
                              value={account.attributes.name}
                              tooltip={AccountAttributeDescriptions.name}
                            />
                          }
                        />
                        <Attribute.Field
                          label="短名称"
                          variant="none"
                          value={
                            <Attribute.Value
                              type="raw"
                              value={account.attributes.slug}
                              tooltip={AccountAttributeDescriptions.slug}
                            />
                          }
                        />
                      </div>
                    </div>
                  )}
                </Motion.Resize>
              )}
            </div>

            <div className="flex flex-col space-y-2">
              <h2 className="font-owners-wide text-lg text-content-loud">
                你自己
              </h2>
              <p className="font-owners-text text-sm text-content-muted">
                管理个人设置和资料。
              </p>
            </div>
            <div className="overflow-hidden rounded border border-accent bg-background shadow-sm dark:border-none dark:bg-background-1">
              {user && (
                <Motion.Resize layoutKey={editingProfile ? "edit" : "view"}>
                  {editingProfile ? (
                    <Users.Form.Profile
                      title="编辑个人档案"
                      onClose={() => setEditingProfile(false)}
                    />
                  ) : (
                    <div className="flex flex-col">
                      <div className="flex items-center justify-end border-b border-accent bg-background-1 p-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingProfile(true)}
                          className="border-none bg-background-4 dark:bg-background-2"
                        >
                          编辑个人档案
                        </Button>
                      </div>
                      <div className="flex flex-col gap-4 p-4">
                        <Attribute.Field
                          label="电子邮箱"
                          variant="none"
                          value={
                            <Attribute.Value
                              type="raw"
                              value={user.attributes.email}
                              tooltip={UserAttributeDescriptions.email}
                            />
                          }
                        />
                        <Attribute.Field
                          label="名"
                          variant="none"
                          value={
                            <Attribute.Value
                              type="string"
                              value={user.attributes.firstName}
                              tooltip={UserAttributeDescriptions.firstName}
                              emptyLabel="未设置"
                            />
                          }
                        />
                        <Attribute.Field
                          label="姓"
                          variant="none"
                          value={
                            <Attribute.Value
                              type="string"
                              value={user.attributes.lastName}
                              tooltip={UserAttributeDescriptions.lastName}
                              emptyLabel="未设置"
                            />
                          }
                        />
                      </div>
                    </div>
                  )}
                </Motion.Resize>
              )}
            </div>

            <div className="flex flex-col space-y-2">
              <h2 className="font-owners-wide text-lg text-content-loud">
                管理后台
              </h2>
              <p className="font-owners-text text-sm text-content-muted">
                管理门户外观与偏好。
              </p>
            </div>
            <div className="overflow-hidden rounded border border-accent bg-background shadow-sm dark:border-none dark:bg-background-1">
              <div className="flex flex-col gap-4 p-4">
                <Attribute.Field
                  label="主题"
                  variant="none"
                  value={
                    <Select
                      value={mounted ? (theme ?? "system") : undefined}
                      onValueChange={setTheme}
                    >
                      <SelectTrigger size="sm" className="w-36">
                        <SelectValue placeholder="跟随系统" />
                      </SelectTrigger>
                      <SelectContent align="end">
                        <SelectItem value="light">浅色</SelectItem>
                        <SelectItem value="dark">深色</SelectItem>
                        <SelectItem value="system">跟随系统</SelectItem>
                      </SelectContent>
                    </Select>
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </ScrollArea>
    </section>
  )
}

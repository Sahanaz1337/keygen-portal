import { useForm } from "react-hook-form"
import { useNavigate, useSearch, Link } from "@tanstack/react-router"
import { zodResolver } from "@hookform/resolvers/zod"

import { Button } from "@/components/ui/button"

import * as keygen from "@/keygen"

import * as Schemas from "@/schemas"
import * as Forms from "@/components/forms"

import Fields from "./fields"
import * as Loading from "@/components/loading"

export default function AccountForm() {
  const navigate = useNavigate()
  const { redirect, env } = useSearch({ from: "/auth/" })

  const form = useForm<Schemas.Auth.AccountValues>({
    resolver: zodResolver(Schemas.Auth.AccountSchema),
    mode: "onChange",
    defaultValues: { slug: "" },
  })

  function onSubmit({ slug }: Schemas.Auth.AccountValues) {
    const value = form.getValues("slug").trim()
    const email = Schemas.Auth.LoginSchema.safeParse({ email: value }).success
      ? value
      : undefined

    void navigate({
      to: "/$accountId/auth/login",
      params: { accountId: slug },
      search: { email, redirect, env },
    })
  }

  const { isSubmitting } = form.formState

  return (
    <Forms.Provider form={form} guard={false}>
      <Forms.Container.Page>
        <section className="flex w-80 flex-col justify-center">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void form.handleSubmit(onSubmit)(e)
            }}
            noValidate
            className="my-3 w-full space-y-7"
          >
            <Forms.Section.Header variant="auth">
              登录管理后台
            </Forms.Section.Header>

            <Fields include={["slug"]} autoFocus="slug" />

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <Loading.Dots className="bg-background" />
              ) : (
                "继续"
              )}
            </Button>
          </form>

          {!keygen.config.hasFixedAccount && (
            <div className="space-x-2 rounded border border-content-subdued p-2 text-center text-sm select-none">
              <span className="text-content-subdued">还没有账户？</span>
              <Button
                asChild
                variant="link"
                size="link"
                className="text-content-loud"
              >
                <Link
                  to="/auth/register"
                  className="underline-slide py-0.5 font-bold"
                >
                  创建一个
                </Link>
              </Button>
            </div>
          )}
        </section>
      </Forms.Container.Page>
    </Forms.Provider>
  )
}

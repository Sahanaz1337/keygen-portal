import { useState, useCallback } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useParams } from "@tanstack/react-router"
import { differenceInSeconds, parseISO } from "date-fns"

import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  FormField,
  FormItem,
  FormControl,
  FormMessage,
} from "@/components/ui/form"

import { Copy } from "lucide-react"

import * as Schemas from "@/schemas"

import {
  TtlMode,
  TtlModeLabels,
  SigningAlgorithm,
  SigningAlgorithmLabels,
} from "@/types/files"

import { toast } from "@/lib/toast"
import { downloadBlob } from "@/lib/download"
import { formatTtlLabel } from "@/lib/licenses"
import { SECONDS_PER_DAY } from "@/lib/temporal"

import { useGetLicense, useCheckOutLicense } from "@/queries/licenses"

import * as Forms from "@/components/forms"
import MultiSelect from "@/components/multi-select"

import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"

import { copyToClipboard } from "@/lib/clipboard"

import GuardModal from "@/components/guard-modal"
import DurationInput from "@/components/duration-input"

const INCLUDE_OPTIONS = [
  { value: "entitlements", label: "权益" },
  { value: "product", label: "产品" },
  { value: "policy", label: "授权策略" },
  { value: "group", label: "分组" },
  { value: "owner", label: "所有者" },
  { value: "users", label: "用户" },
]

interface CheckOutLicenseFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function CheckOutLicenseForm({
  open,
  onOpenChange,
}: CheckOutLicenseFormProps) {
  const { id } = useParams({ from: "/$accountId/app/licenses/$id" })
  const license = useGetLicense(id)
  const checkOutLicense = useCheckOutLicense(id)

  const expiry = license.data?.attributes.expiry
  const expiryTtl = expiry
    ? differenceInSeconds(parseISO(expiry), new Date())
    : null

  const [showResult, setShowResult] = useState(false)
  const [certificate, setCertificate] = useState("")

  const form = useForm<
    Schemas.Licenses.CheckOutFormValues,
    unknown,
    Schemas.Licenses.CheckOutValues
  >({
    resolver: zodResolver(Schemas.Licenses.CheckOutSchema),
    mode: "onChange",
    defaultValues: {
      ttlMode: TtlMode.Default,
      encryptEnabled: false,
      include: [],
      ttl: SECONDS_PER_DAY * 30,
      algorithm: SigningAlgorithm.Ed25519,
    },
  })

  const ttlMode = useWatch({ control: form.control, name: "ttlMode" })
  const encryptEnabled = useWatch({
    control: form.control,
    name: "encryptEnabled",
  })
  const include =
    useWatch({
      control: form.control,
      name: "include",
    }) ?? []
  const ttl = useWatch({ control: form.control, name: "ttl" }) ?? null
  const algorithm = useWatch({ control: form.control, name: "algorithm" })

  const handleCheckOut = useCallback(
    (values: Schemas.Licenses.CheckOutValues) => {
      const ttl = values.ttlMode === TtlMode.Expiry ? expiryTtl : values.ttl

      checkOutLicense.mutate(
        { ...values, ttl },
        {
          onSuccess: (licenseFile) => {
            setCertificate(licenseFile.attributes.certificate)
            setShowResult(true)
          },
          onError: () => {
            toast({
              message: "卡密签出失败",
              variant: "error",
            })
          },
        },
      )
    },
    [checkOutLicense, expiryTtl],
  )

  const handleOpenChange = useCallback(
    (value: boolean) => {
      onOpenChange(value)
      if (!value) {
        setShowResult(false)
        setCertificate("")
      }
    },
    [onOpenChange],
  )

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Overlay open={open} onOpenChange={handleOpenChange} />

      {!showResult && (
        <Forms.Container.Dialog
          open={open}
          onOpenChange={handleOpenChange}
          disableOverlay
        >
          <Forms.Layout.Wizard
            onSubmit={handleCheckOut}
            autoClose={false}
            isPending={checkOutLicense.isPending}
            submitLabel="签出卡密文件"
            description="正在签出卡密文件"
          >
            <Forms.Section.Step
              crumb="Include relationships"
              fields={["include"]}
            >
              <Forms.Section.Card title="关联信息">
                <FormField
                  control={form.control}
                  name="include"
                  render={({ field }) => (
                    <FormItem>
                      <Forms.Field.Header
                        label="关联信息"
                        variant="stacking"
                        tooltip="选择需要写入卡密文件的资源关联项。"
                      >
                        <FormControl>
                          <MultiSelect
                            value={field.value ?? []}
                            onChange={(value) => field.onChange(value ?? [])}
                            options={INCLUDE_OPTIONS}
                            placeholder="选择关联项…"
                          />
                        </FormControl>
                      </Forms.Field.Header>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </Forms.Section.Card>
            </Forms.Section.Step>

            <Forms.Section.Step
              crumb="Time to live"
              fields={["ttlMode", "ttl"]}
            >
              <Forms.Section.Card title="有效时长">
                <FormField
                  control={form.control}
                  name="ttlMode"
                  render={({ field }) => (
                    <FormItem>
                      <Forms.Field.Header
                        label="TTL"
                        variant="stacking"
                        tooltip="A time-to-live (TTL) defines how long before the license file expires.
                                  If no TTL is set, the license file will default to a TTL of 30 days."
                      >
                        <Select
                          value={field.value}
                          onValueChange={(value) => {
                            const mode = value as TtlMode
                            if (mode === TtlMode.Expiry) {
                              form.setValue("ttl", expiryTtl)
                            } else if (mode === TtlMode.None) {
                              form.setValue("ttl", null)
                            } else {
                              form.resetField("ttl")
                            }
                            field.onChange(mode)
                          }}
                        >
                          <FormControl>
                            <SelectTrigger className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {Object.values(TtlMode).map((mode) => (
                              <SelectItem key={mode} value={mode}>
                                {TtlModeLabels[mode]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Forms.Field.Header>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="ttl"
                  render={({ field }) => (
                    <FormItem>
                      <Forms.Field.Header
                        label="时长"
                        variant="stacking"
                        tooltip="设置卡密文件的自定义有效时长。"
                      >
                        <FormControl>
                          <DurationInput
                            value={field.value}
                            onChange={field.onChange}
                            units={["days", "weeks", "months", "years"]}
                            disabled={ttlMode !== TtlMode.Custom}
                            disabledTooltip="Enable a custom TTL to configure this field."
                          />
                        </FormControl>
                      </Forms.Field.Header>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </Forms.Section.Card>
            </Forms.Section.Step>

            <Forms.Section.Step
              crumb="Additional configuration"
              fields={["encrypt", "algorithm"]}
            >
              <Forms.Section.Card title="附加选项">
                <FormField
                  control={form.control}
                  name="encryptEnabled"
                  render={({ field }) => (
                    <FormItem>
                      <Forms.Field.Header
                        label="加密卡密文件"
                        variant="inline"
                        tooltip="加密可以进一步保护离线授权。"
                      >
                        <FormControl>
                          <Checkbox
                            checked={!!field.value}
                            onCheckedChange={(value) => field.onChange(!!value)}
                          />
                        </FormControl>
                      </Forms.Field.Header>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="algorithm"
                  render={({ field }) => (
                    <FormItem>
                      <Forms.Field.Header
                        label="签名算法"
                        variant="stacking"
                        tooltip="为卡密文件签名的密码算法。"
                      >
                        <FormControl>
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Object.values(SigningAlgorithm).map((alg) => (
                                <SelectItem key={alg} value={alg}>
                                  {SigningAlgorithmLabels[alg]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormControl>
                      </Forms.Field.Header>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </Forms.Section.Card>

              <div className="space-y-2 px-8 text-sm text-content-subdued">
                <p>签出会生成卡密文件，可解码后在离线或隔离环境使用。</p>
                <ul className="list-inside list-disc space-y-2">
                  <li>
                    You're currently checking out an{" "}
                    {encryptEnabled ? "已加密" : "未加密"} 卡密文件，签名算法为{" "}
                    {SigningAlgorithmLabels[algorithm as SigningAlgorithm] ??
                      algorithm}
                    {encryptEnabled && " and encrypted with AES-256-GCM"}.
                  </li>
                  {include.length > 0 && (
                    <li>卡密文件将包含以下关联项。 {include.join(", ")}.</li>
                  )}
                  <li>
                    {ttlMode === TtlMode.Custom
                      ? `The license file has a TTL of ${formatTtlLabel(ttl)}.`
                      : ttlMode === TtlMode.Expiry
                        ? "卡密文件的有效期与卡密到期时间一致。"
                        : ttlMode === TtlMode.None
                          ? "卡密文件永久有效。"
                          : "默认有效期为 30 天。"}
                  </li>
                </ul>
              </div>
            </Forms.Section.Step>
          </Forms.Layout.Wizard>
        </Forms.Container.Dialog>
      )}

      {showResult && (
        <GuardModal
          open={open}
          onOpenChange={handleOpenChange}
          title="签出摘要"
          warning={
            "Once this modal is closed, the license file cannot be read again.\nPlease download the file and store it in a safe location before continuing."
          }
          acknowledgment="I understand and/or I have downloaded or copied the license file."
          action={{
            label: "下载文件",
            onClick: () => downloadBlob(certificate, `license-${id}.lic`),
          }}
        >
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                void copyToClipboard(certificate)
              }}
              className="absolute top-3 right-3 z-10 h-7 w-7"
            >
              <Copy className="size-3.5" />
            </Button>

            <ScrollArea className="h-64 rounded border border-accent">
              <pre className="p-3 font-mono text-sm leading-snug break-all whitespace-pre-wrap">
                {certificate}
              </pre>
            </ScrollArea>
          </div>
        </GuardModal>
      )}
    </Forms.Provider>
  )
}

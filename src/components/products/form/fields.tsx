import { useFormContext } from "react-hook-form"

import { Award, Unlock, Lock } from "lucide-react"

import { Input } from "@/components/ui/input"
import {
  FormField,
  FormItem,
  FormControl,
  FormMessage,
} from "@/components/ui/form"

import * as Schemas from "@/schemas"
import {
  DistributionStrategy,
  DistributionStrategyDescriptions,
  KnownPlatforms,
  ProductPermissions,
  ProductFormFieldDescriptions,
  ProductCreateFormFieldDescriptions,
  ProductEditFormFieldDescriptions,
} from "@/types/products"
import { type FieldVariant } from "@/components/forms/field"

import * as Forms from "@/components/forms"
import TagInput from "@/components/tag-input"
import MetadataInput from "@/components/metadata-input"
import PermissionSelect from "@/components/permission-select"
import { CardSelector, CardOption } from "@/components/card-selector"

type Descriptions = typeof ProductFormFieldDescriptions

interface ProductsFormFieldsProps {
  include?: Schemas.Products.FieldNames[]
  exclude?: Schemas.Products.FieldNames[]
  autoFocus?: Schemas.Products.FieldNames
  titleVariant?: boolean
  fieldVariant?: FieldVariant
  schema?: Schemas.Products.SchemaNames
}

const INCLUDE_DEFAULT_FIELDS: Schemas.Products.FieldNames[] = [
  "name",
  "code",
  "url",
  "distributionStrategy",
  "permissions",
  "platforms",
  "metadata",
]

export default function ProductsFormFields({
  include,
  exclude = [],
  autoFocus,
  titleVariant,
  fieldVariant = "row",
  schema,
}: ProductsFormFieldsProps) {
  const descriptions =
    schema === "create"
      ? ProductCreateFormFieldDescriptions
      : schema === "edit"
        ? ProductEditFormFieldDescriptions
        : ProductFormFieldDescriptions

  const fields = include
    ? include
    : INCLUDE_DEFAULT_FIELDS.filter((field) => !exclude.includes(field))

  return (
    <>
      {fields.map((field) => {
        switch (field) {
          case "name":
            return (
              <NameField
                key="name"
                autoFocus={autoFocus === "name"}
                titleVariant={titleVariant}
                fieldVariant={fieldVariant}
                descriptions={descriptions}
              />
            )
          case "code":
            return (
              <CodeField
                key="code"
                autoFocus={autoFocus === "code"}
                fieldVariant={fieldVariant}
                descriptions={descriptions}
              />
            )
          case "url":
            return (
              <UrlField
                key="url"
                autoFocus={autoFocus === "url"}
                fieldVariant={fieldVariant}
                descriptions={descriptions}
              />
            )
          case "distributionStrategy":
            return <DistributionStrategyField key="distributionStrategy" />
          case "permissions":
            return (
              <PermissionsField
                key="permissions"
                schema={schema}
                autoFocus={autoFocus === "permissions"}
                fieldVariant={fieldVariant}
                descriptions={descriptions}
              />
            )
          case "platforms":
            return (
              <PlatformsField
                key="platforms"
                autoFocus={autoFocus === "platforms"}
                fieldVariant={fieldVariant}
                descriptions={descriptions}
              />
            )
          case "metadata":
            return (
              <MetadataField
                key="metadata"
                autoFocus={autoFocus === "metadata"}
                descriptions={descriptions}
              />
            )
          default:
            return null
        }
      })}
    </>
  )
}

function NameField({
  autoFocus,
  titleVariant,
  fieldVariant = "row",
  descriptions,
}: {
  autoFocus?: boolean
  titleVariant?: boolean
  fieldVariant?: FieldVariant
  descriptions: Descriptions
}) {
  const form = useFormContext<Schemas.Products.AllValues>()

  return (
    <FormField
      control={form.control}
      name="name"
      render={({ field }) => (
        <FormItem>
          <Forms.Field.Header
            label="产品名称"
            variant={fieldVariant}
            tooltip={descriptions.name}
          >
            <FormControl>
              {titleVariant ? (
                <Input
                  {...field}
                  variant="title"
                  placeholder="输入产品名称…"
                  className="h-14 border-accent px-4 text-xl placeholder:text-content-subdued! md:text-2xl"
                  autoFocus={autoFocus ?? field.value.length === 0}
                  autoComplete="off"
                />
              ) : (
                <Input
                  {...field}
                  placeholder="输入产品名称…"
                  autoFocus={autoFocus}
                  autoComplete="off"
                />
              )}
            </FormControl>
          </Forms.Field.Header>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function CodeField({
  autoFocus,
  fieldVariant = "row",
  descriptions,
}: {
  autoFocus?: boolean
  fieldVariant?: FieldVariant
  descriptions: Descriptions
}) {
  const form = useFormContext<Schemas.Products.AllValues>()

  return (
    <FormField
      control={form.control}
      name="code"
      render={({ field }) => (
        <FormItem>
          <Forms.Field.Header
            label="代码"
            variant={fieldVariant}
            tooltip={descriptions.code}
          >
            <FormControl>
              <Input {...field} placeholder="example" autoFocus={autoFocus} />
            </FormControl>
          </Forms.Field.Header>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function UrlField({
  autoFocus,
  fieldVariant = "row",
  descriptions,
}: {
  autoFocus?: boolean
  fieldVariant?: FieldVariant
  descriptions: Descriptions
}) {
  const form = useFormContext<Schemas.Products.AllValues>()

  return (
    <FormField
      control={form.control}
      name="url"
      render={({ field }) => (
        <FormItem>
          <Forms.Field.Header
            label="URL"
            variant={fieldVariant}
            tooltip={descriptions.url}
            optional
          >
            <FormControl>
              <Input
                {...field}
                value={field.value ?? ""}
                placeholder="https://example.com"
                autoFocus={autoFocus}
              />
            </FormControl>
          </Forms.Field.Header>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function DistributionStrategyField() {
  const form = useFormContext<Schemas.Products.AllValues>()

  const strategyOptions: CardOption<DistributionStrategy>[] = [
    {
      value: DistributionStrategy.Licensed,
      label: "需要授权",
      icon: <Award className="size-6 text-content-subdued md:size-5" />,
      tooltip: DistributionStrategyDescriptions[DistributionStrategy.Licensed],
    },
    {
      value: DistributionStrategy.Open,
      label: "开放",
      icon: <Unlock className="size-6 text-content-subdued md:size-5" />,
      tooltip: DistributionStrategyDescriptions[DistributionStrategy.Open],
    },
    {
      value: DistributionStrategy.Closed,
      label: "已关闭",
      icon: <Lock className="size-6 text-content-subdued md:size-5" />,
      tooltip: DistributionStrategyDescriptions[DistributionStrategy.Closed],
    },
  ]

  return (
    <FormField
      control={form.control}
      name="distributionStrategy"
      render={({ field }) => (
        <FormItem>
          <CardSelector
            options={strategyOptions}
            value={field.value}
            onChange={(value: DistributionStrategy) => {
              field.onChange(value)
            }}
            columns={3}
          />
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

const PERMISSION_OPTIONS = ProductPermissions.map((permission) => ({
  label: permission,
  value: permission,
}))

function PermissionsField({
  schema,
  autoFocus,
  fieldVariant = "row",
  descriptions,
}: {
  schema?: Schemas.Products.SchemaNames
  autoFocus?: boolean
  fieldVariant?: FieldVariant
  descriptions: Descriptions
}) {
  const form = useFormContext<Schemas.Products.AllValues>()

  return (
    <FormField
      control={form.control}
      name="permissions"
      render={({ field }) => (
        <FormItem>
          <Forms.Field.Header
            label="权限"
            variant={fieldVariant}
            tooltip={descriptions.permissions}
            optional
          >
            <PermissionSelect
              value={field.value}
              onChange={field.onChange}
              options={PERMISSION_OPTIONS}
              defaults={ProductPermissions}
              includeNone={schema === "edit"}
              includeWildcard
              placeholder={schema === "create" ? "留空使用默认值" : "选择权限…"}
              autoFocus={autoFocus}
            />
          </Forms.Field.Header>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function PlatformsField({
  autoFocus,
  fieldVariant = "row",
  descriptions,
}: {
  autoFocus?: boolean
  fieldVariant?: FieldVariant
  descriptions: Descriptions
}) {
  const form = useFormContext<Schemas.Products.AllValues>()

  return (
    <FormField
      control={form.control}
      name="platforms"
      render={() => (
        <FormItem>
          <Forms.Field.Header
            label="平台"
            variant={fieldVariant}
            tooltip={descriptions.platforms}
            optional
          >
            <TagInput
              name="platforms"
              placeholder="例如 Windows, macOS, Linux"
              options={KnownPlatforms}
              autoFocus={autoFocus}
            />
          </Forms.Field.Header>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function MetadataField({
  autoFocus,
  descriptions,
}: {
  autoFocus?: boolean
  descriptions: Descriptions
}) {
  const form = useFormContext<Schemas.Products.AllValues>()

  return (
    <FormField
      control={form.control}
      name="metadata"
      render={() => (
        <FormItem>
          <MetadataInput<Schemas.Products.AllValues>
            name="metadata"
            tooltip={descriptions.metadata}
            optional
            autoFocus={autoFocus}
          />
        </FormItem>
      )}
    />
  )
}

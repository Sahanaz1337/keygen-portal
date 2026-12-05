import {
  CircleDot,
  Clock,
  Activity,
  Shield,
  User,
  Users,
  ClockAlert,
  UserCheck,
  UserX,
  Workflow,
  Box,
  SquareStack,
  Network,
  Braces,
} from "lucide-react"

import { useState, useCallback } from "react"

import * as Filters from "@/components/filter-bar"

import { useListProducts } from "@/queries/products"
import { useListPolicies } from "@/queries/policies"
import { useListUsers } from "@/queries/users"
import { useListGroups } from "@/queries/groups"
import { LicenseStatus, LicenseStatusLabels } from "@/types/licenses"
import { type LicenseFilters } from "@/queries/licenses"

const DURATION_PRESETS = [
  { label: "3 天", value: "P3D" },
  { label: "7 天", value: "P7D" },
  { label: "30 天", value: "P30D" },
  { label: "60 天", value: "P60D" },
  { label: "90 天", value: "P90D" },
  { label: "1 年", value: "P1Y" },
] as const

const STATUS_OPTIONS = Object.values(LicenseStatus).map((status) => ({
  label: LicenseStatusLabels[status],
  value: status,
}))

const EXPIRES_OPTIONS = [
  {
    type: "duration",
    label: "范围内",
    op: "within",
    options: DURATION_PRESETS,
  },
  { type: "date", label: "等于", op: "on" },
  { type: "date", label: "早于", op: "before" },
  { type: "date", label: "晚于", op: "after" },
] as const

const EXPIRED_OPTIONS = [
  {
    type: "duration",
    label: "范围内",
    op: "within",
    options: DURATION_PRESETS,
  },
  { type: "date", label: "等于", op: "on" },
  { type: "date", label: "早于", op: "before" },
  { type: "date", label: "晚于", op: "after" },
] as const

const ACTIVITY_OPTIONS = [
  {
    type: "duration",
    label: "在范围内",
    op: "inside",
    options: DURATION_PRESETS,
  },
  {
    type: "duration",
    label: "在范围外",
    op: "outside",
    options: DURATION_PRESETS,
  },
  { type: "date", label: "早于", op: "before" },
  { type: "date", label: "晚于", op: "after" },
] as const

const ACTIVATIONS_OPTIONS = [
  { label: "等于", op: "eq" },
  { label: "大于", op: "gt" },
  { label: "至少", op: "gte" },
  { label: "小于", op: "lt" },
  { label: "至多", op: "lte" },
] as const

interface LicenseFilterBarProps {
  filters: LicenseFilters
  onChange: (filters: LicenseFilters) => void
}

export default function LicenseFilterBar({
  filters,
  onChange,
}: LicenseFilterBarProps) {
  const filterCount = Object.values(filters).filter((v) => v != null).length

  // NB(ezekg) lazy queries that only pop off on first resource filter activation
  const [enabled, setEnabled] = useState<Record<string, boolean>>({})
  const enable = useCallback((key: string) => {
    setEnabled((prev) => (prev[key] ? prev : { ...prev, [key]: true }))
  }, [])

  const { data: products = [] } = useListProducts(
    { cursor: "", pageSize: 10 },
    { enabled: !!enabled.products },
  )
  const { data: policies = [] } = useListPolicies(
    { cursor: "", pageSize: 10 },
    { enabled: !!enabled.policies },
  )
  const { data: users = [] } = useListUsers(
    { cursor: "", pageSize: 10 },
    { enabled: !!enabled.users },
  )
  const { data: groups = [] } = useListGroups(
    { cursor: "", pageSize: 10 },
    { enabled: !!enabled.groups },
  )

  return (
    <Filters.FilterBar
      filterCount={filterCount}
      onClearAll={() => onChange({})}
      pinned={
        <Filters.EnumFilter
          label="状态"
          icon={CircleDot}
          options={STATUS_OPTIONS}
          value={filters.status}
          onChange={(status) => onChange({ ...filters, status })}
        />
      }
    >
      <Filters.TemporalFilter
        label="到期时间"
        icon={Clock}
        options={EXPIRES_OPTIONS}
        value={filters.expires}
        onChange={(expires) => onChange({ ...filters, expires })}
      />
      <Filters.TemporalFilter
        label="已过期"
        icon={ClockAlert}
        options={EXPIRED_OPTIONS}
        value={filters.expired}
        onChange={(expired) => onChange({ ...filters, expired })}
      />
      <Filters.TemporalFilter
        label="活跃度"
        icon={Activity}
        options={ACTIVITY_OPTIONS}
        value={filters.activity}
        onChange={(activity) => onChange({ ...filters, activity })}
      />
      <Filters.BooleanFilter
        label="已激活"
        icon={Workflow}
        value={filters.activated}
        onChange={(activated) => onChange({ ...filters, activated })}
      />
      <Filters.NumericFilter
        label="激活数量"
        icon={Network}
        options={ACTIVATIONS_OPTIONS}
        value={filters.activations}
        onChange={(activations) => onChange({ ...filters, activations })}
      />
      <Filters.BooleanFilter
        label="已分配"
        icon={UserCheck}
        value={filters.assigned}
        onChange={(assigned) => onChange({ ...filters, assigned })}
      />
      <Filters.BooleanFilter
        label="未分配"
        icon={UserX}
        value={filters.unassigned}
        onChange={(unassigned) => onChange({ ...filters, unassigned })}
      />
      <Filters.ResourceFilter
        label="产品"
        icon={Box}
        resource="products"
        options={products}
        value={filters.product}
        onDraft={() => enable("products")}
        onChange={(product) => onChange({ ...filters, product })}
      />
      <Filters.ResourceFilter
        label="授权策略"
        icon={Shield}
        resource="policies"
        options={policies}
        value={filters.policy}
        onDraft={() => enable("policies")}
        onChange={(policy) => onChange({ ...filters, policy })}
      />
      <Filters.ResourceFilter
        label="所有者"
        icon={User}
        resource="users"
        options={users}
        value={filters.owner}
        onDraft={() => enable("users")}
        onChange={(owner) => onChange({ ...filters, owner })}
      />
      <Filters.ResourceFilter
        label="用户"
        icon={Users}
        resource="users"
        options={users}
        value={filters.user}
        onDraft={() => enable("users")}
        onChange={(user) => onChange({ ...filters, user })}
      />
      <Filters.ResourceFilter
        label="分组"
        icon={SquareStack}
        resource="groups"
        options={groups}
        value={filters.group}
        onDraft={() => enable("groups")}
        onChange={(group) => onChange({ ...filters, group })}
      />
      <Filters.MetadataFilter
        label="元数据"
        icon={Braces}
        value={filters.metadata}
        onChange={(metadata) => onChange({ ...filters, metadata })}
      />
    </Filters.FilterBar>
  )
}

import { Badge } from "@/components/ui/badge"

interface EmptyCellProps {
  label?: string
}

export default function EmptyCell({
  label = "未设置",
}: EmptyCellProps): React.ReactElement {
  return <Badge variant="disabled">{label}</Badge>
}

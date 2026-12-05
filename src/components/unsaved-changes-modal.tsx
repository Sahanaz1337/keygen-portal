import ConfirmationModal from "@/components/confirmation-modal"

interface UnsavedChangesModalProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
}

export default function UnsavedChangesModal({
  open,
  onClose,
  onConfirm,
}: UnsavedChangesModalProps) {
  return (
    <ConfirmationModal
      title="有未保存的更改"
      description="未保存的更改将会丢失。确定继续吗？"
      label="放弃"
      variant="destructive"
      open={open}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  )
}

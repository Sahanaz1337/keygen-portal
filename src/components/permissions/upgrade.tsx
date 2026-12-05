import { Button } from "@/components/ui/button"

import { Lock } from "lucide-react"

import { PRICING_URL } from "@/lib/url"

import * as Forms from "@/components/forms"
import * as Skeletons from "@/components/skeletons"
import LockedOverlay from "@/components/locked-overlay"

export default function PermissionsUpgrade() {
  return (
    <Forms.Field.Header label="权限" variant="stacking">
      <LockedOverlay
        className="h-64"
        icon={<Lock className="size-4" />}
        title="自定义权限需要企业版"
        description="自定义账户内用户、卡密、产品和令牌的权限需要 Keygen 企业版。"
        action={
          <Button size="sm" asChild>
            <a href={PRICING_URL} target="_blank" rel="noreferrer">
              查看价格
            </a>
          </Button>
        }
      >
        <Skeletons.PermissionSelect static />
      </LockedOverlay>
    </Forms.Field.Header>
  )
}

import { Metadata } from "next"
import { Suspense } from "react"

import VerifyAccount from "@modules/account/components/verify-account"

export const metadata: Metadata = {
  title: "אימות אימייל",
  description: "אמתו את כתובת האימייל כדי להשלים את ההרשמה.",
}

export default function VerifyAccountPage() {
  return (
    <div className="w-full flex justify-center px-8 py-12">
      <Suspense
        fallback={
          <p className="text-base-regular text-ui-fg-base">
            מאמתים את האימייל...
          </p>
        }
      >
        <VerifyAccount />
      </Suspense>
    </div>
  )
}

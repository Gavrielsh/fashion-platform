import { Metadata } from "next"

import { STORE_NAME } from "@lib/util/site"
import { PlaceholderNotice, PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

export const metadata: Metadata = {
  title: "צור קשר",
  description: `איך יוצרים קשר עם ${STORE_NAME}.`,
}

export default function ContactPage() {
  return (
    <PolicyPage title={"צור קשר"}>
      <PlaceholderNotice />
      <p>
        שאלות על הזמנה, משלוח או החזרה? פנו אל {STORE_NAME}{" "}
        שירות הלקוחות וציינו את מספר ההזמנה.
      </p>
    </PolicyPage>
  )
}

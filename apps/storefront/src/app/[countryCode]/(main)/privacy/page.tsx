import { Metadata } from "next"

import { STORE_NAME } from "@lib/util/site"
import { PlaceholderNotice, PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

export const metadata: Metadata = {
  title: "מדיניות פרטיות",
  description: `איך ${STORE_NAME} אוספת ומשתמשת במידע אישי.`,
}

export default function PrivacyPage() {
  return (
    <PolicyPage title={"מדיניות פרטיות"}>
      <PlaceholderNotice />
      <p>
        {STORE_NAME} אוספת את המידע שמוזן בתשלום, כמו שם, אימייל וכתובת למשלוח, כדי לטפל בהזמנה ולשלוח אותה.
      </p>
      <p>
        פרטי התשלום מטופלים אצל ספק הסליקה ואינם נשמרים בחנות. העוגיות משמשות לשמירת סל הקניות וההתחברות.
      </p>
    </PolicyPage>
  )
}

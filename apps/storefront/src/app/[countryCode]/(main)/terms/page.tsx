import { Metadata } from "next"

import { STORE_NAME } from "@lib/util/site"
import { PlaceholderNotice, PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

export const metadata: Metadata = {
  title: "תנאי שימוש",
  description: `התנאים החלים על רכישות ב-${STORE_NAME}.`,
}

export default function TermsPage() {
  return (
    <PolicyPage title={"תנאי שימוש"}>
      <PlaceholderNotice />
      <p>
        בביצוע הזמנה ב {STORE_NAME} את/ה מסכים/ה לתנאים אלה. המחירים, הזמינות ואפשרויות המשלוח מוצגים בעמודי המוצרים ובתשלום, ועשויים להשתנות ללא הודעה מוקדמת.
      </p>
      <p>
        אישור הזמנה נשלח באימייל לאחר קבלת התשלום. החזרות והחזרים כספיים מטופלים לפי מדיניות ההחזרות.
      </p>
    </PolicyPage>
  )
}

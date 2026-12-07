import { Metadata } from "next"

import { getStorePolicies } from "@lib/data/store-policies"
import { PoliciesUnavailable, PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

export const metadata: Metadata = {
  title: "מדיניות החזרות",
  description: "איך מחזירים פריטים ומקבלים החזר.",
}

export default async function ReturnsPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const { current } = await getStorePolicies(countryCode)

  return (
    <PolicyPage title={"מדיניות החזרות"}>
      {current ? (
        <>
          <p>
            אפשר להחזיר פריטים בתוך {current.returnWindowDays} ימים מקבלת המשלוח. ההחזרה נעשית בדואר.
          </p>
          <p>
            {current.freeReturns
              ? "משלוח ההחזרה בחינם."
              : "עלות משלוח ההחזרה על הלקוח."}
          </p>
        </>
      ) : (
        <PoliciesUnavailable />
      )}
    </PolicyPage>
  )
}

import { Metadata } from "next"

import InteractiveLink from "@modules/common/components/interactive-link"

export const metadata: Metadata = {
  title: "404",
  description: "משהו השתבש",
}

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-64px)]">
      <h1 className="text-2xl-semi text-ui-fg-base">הדף לא נמצא</h1>
      <p className="text-small-regular text-ui-fg-base">
        סל הקניות שחיפשת לא קיים. נקו את העוגיות בדפדפן ונסו שוב.
      </p>
      <InteractiveLink href="/">לדף הבית</InteractiveLink>
    </div>
  )
}

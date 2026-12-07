import { Metadata } from "next"
import StylistChat from "@modules/stylist/components/stylist-chat"

export const metadata: Metadata = {
  title: "סטייליסט אישי",
  description: "תארו מה אתם מחפשים וקבלו פריטים מהמלאי, עם מידות, מחירים והוספה לסל.",
}

export default function StylistPage() {
  return (
    <div className="content-container flex max-w-3xl flex-col gap-6 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold text-ui-fg-base">סטייליסט אישי</h1>
        <p className="text-ui-fg-subtle">
          כתבו מה אתם מחפשים ונמצא יחד פריטים מהמלאי.
        </p>
      </div>
      <StylistChat />
    </div>
  )
}

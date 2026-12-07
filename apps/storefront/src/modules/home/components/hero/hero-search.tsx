"use client"

import { MagnifyingGlass } from "@medusajs/icons"
import { useParams, useRouter } from "next/navigation"
import { useState } from "react"

/** Free-text search into the catalog. Natural-language search arrives with the AI stylist. */
const HeroSearch = () => {
  const [query, setQuery] = useState("")
  const router = useRouter()
  const { countryCode } = useParams<{ countryCode: string }>()

  return (
    <form
      role="search"
      className="flex w-full max-w-xl items-center gap-2 rounded-full border border-ui-border-strong bg-ui-bg-base px-5 py-3 shadow-sm focus-within:border-ui-fg-base"
      onSubmit={(e) => {
        e.preventDefault()
        const q = query.trim()
        if (q) {
          router.push(`/${countryCode}/search?q=${encodeURIComponent(q)}`)
        }
      }}
    >
      <MagnifyingGlass className="shrink-0 text-ui-fg-muted" />
      <label htmlFor="hero-search" className="sr-only">
        חיפוש מוצרים
      </label>
      <input
        id="hero-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="מה מחפשים היום? למשל: סניקרס לבנות"
        className="w-full bg-transparent text-base outline-none placeholder:text-ui-fg-muted"
      />
      <button
        type="submit"
        className="shrink-0 rounded-full bg-ui-fg-base px-4 py-1.5 text-sm text-ui-bg-base"
      >
        חיפוש
      </button>
    </form>
  )
}

export default HeroSearch

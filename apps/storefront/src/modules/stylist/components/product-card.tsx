"use client"

import { addToCart } from "@lib/data/cart"
import type { ProductCard as ProductCardData } from "@lib/stylist/protocol"
import { notifyCartUpdated } from "@lib/util/cart-events"
import { convertToLocale } from "@lib/util/money"
import { clx } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Thumbnail from "@modules/products/components/thumbnail"
import { useParams } from "next/navigation"
import { useMemo, useState } from "react"

type Selection = Record<string, string>

function defaultSelection(product: ProductCardData): Selection {
  const variant = product.variants.find((v) => v.in_stock) ?? product.variants[0]
  return variant ? { ...variant.options } : {}
}

function matches(options: Selection, selection: Selection) {
  return Object.entries(selection).every(([title, value]) => options[title] === value)
}

/**
 * A product card from the stylist's component registry. Price and stock
 * come from Medusa via the server; adding to the cart uses the same
 * server action as the product page.
 */
export default function StylistProductCard({ product }: { product: ProductCardData }) {
  const countryCode = useParams().countryCode as string
  const [selection, setSelection] = useState<Selection>(() => defaultSelection(product))
  const [state, setState] = useState<"idle" | "adding" | "added" | "error">("idle")

  const variant = useMemo(
    () => product.variants.find((v) => matches(v.options, selection)),
    [product.variants, selection]
  )

  // A value is selectable when some in-stock variant has it together with
  // the other values already chosen.
  const isAvailable = (title: string, value: string) =>
    product.variants.some(
      (v) => v.in_stock && matches(v.options, { ...selection, [title]: value })
    )

  const price = variant?.price ?? product.price
  const canAdd = Boolean(variant?.in_stock) && state !== "adding"

  const onAdd = async () => {
    if (!variant) return
    setState("adding")
    try {
      await addToCart({ variantId: variant.id, quantity: 1, countryCode })
      notifyCartUpdated()
      setState("added")
    } catch {
      setState("error")
    }
  }

  return (
    <div
      className="flex w-60 shrink-0 flex-col gap-3 rounded-lg border border-ui-border-base bg-ui-bg-base p-3"
      data-testid="stylist-product-card"
    >
      <LocalizedClientLink href={`/products/${product.handle}`} className="block">
        <Thumbnail thumbnail={product.thumbnail} size="square" alt={product.title} />
      </LocalizedClientLink>
      <div className="flex items-baseline justify-between gap-2">
        <LocalizedClientLink
          href={`/products/${product.handle}`}
          className="txt-compact-medium-plus text-ui-fg-base hover:underline"
        >
          {product.title}
        </LocalizedClientLink>
        {price !== null && (
          <span className="txt-compact-medium text-ui-fg-base">
            {convertToLocale({ amount: price, currency_code: product.currency_code })}
          </span>
        )}
      </div>

      {product.options.map((option) => (
        <div key={option.title} className="flex flex-col gap-1">
          <span className="txt-compact-xsmall text-ui-fg-muted">{option.title}</span>
          <div className="flex flex-wrap gap-1">
            {option.values.map((value) => {
              const selected = selection[option.title] === value
              const available = isAvailable(option.title, value)
              return (
                <button
                  key={value}
                  type="button"
                  disabled={!available}
                  aria-pressed={selected}
                  onClick={() => {
                    setSelection((current) => ({ ...current, [option.title]: value }))
                    setState("idle")
                  }}
                  className={clx(
                    "min-w-9 rounded border px-2 py-1 txt-compact-xsmall transition-colors",
                    selected
                      ? "border-ui-fg-base bg-ui-fg-base text-ui-bg-base"
                      : "border-ui-border-base hover:border-ui-fg-base",
                    !available && "cursor-not-allowed opacity-40 line-through"
                  )}
                >
                  {value}
                </button>
              )
            })}
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={onAdd}
        disabled={!canAdd}
        className="mt-auto rounded-full bg-ui-fg-base px-4 py-2 txt-compact-small-plus text-ui-bg-base transition-opacity hover:opacity-90 disabled:opacity-40"
        data-testid="stylist-add-to-cart"
      >
        {state === "adding"
          ? "מוסיף…"
          : state === "added"
            ? "נוסף לסל ✓"
            : variant?.in_stock
              ? "הוספה לסל"
              : "אזל מהמלאי"}
      </button>
      {state === "error" && (
        <span className="txt-compact-xsmall text-ui-fg-error">
          לא הצלחנו להוסיף לסל. נסו שוב.
        </span>
      )}
    </div>
  )
}

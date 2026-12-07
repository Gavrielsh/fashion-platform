import "server-only"

import { searchCatalog } from "./catalog"
import { Emit } from "./emit"
import { hasAnyFilter, parseShoppingRequest, SearchFilters } from "./intent"
import { ChatTurn } from "./protocol"

const CATEGORY_NAMES: Record<string, string> = {
  shirts: "חולצות",
  sweatshirts: "סווטשירטים",
  pants: "מכנסיים",
  shoes: "נעליים",
}

const START_OPTIONS = ["חולצות", "סווטשירטים", "מכנסיים", "נעליים"]

function describe(filters: SearchFilters): string {
  const parts: string[] = []
  if (filters.category) parts.push(CATEGORY_NAMES[filters.category])
  if (filters.color) parts.push(`בצבע ${filters.color}`)
  if (filters.size) parts.push(`במידה ${filters.size}`)
  if (filters.min_price && filters.max_price) {
    parts.push(`בין ${filters.min_price} ל-${filters.max_price} ₪`)
  } else if (filters.max_price) {
    parts.push(`עד ${filters.max_price} ₪`)
  } else if (filters.min_price) {
    parts.push(`מעל ${filters.min_price} ₪`)
  }
  return parts.join(" ")
}

/**
 * Rule-based stylist: reads filters from the message and searches the
 * catalog. Used when no AI model is configured or the model fails.
 */
export async function runBasicStylist({
  countryCode,
  message,
  history,
  emit,
}: {
  countryCode: string
  message: string
  history: ChatTurn[]
  emit: Emit
}) {
  let filters = parseShoppingRequest(message)

  // "ובמידה M?" refines the last request rather than starting over.
  if (!filters.category) {
    const previous = [...history]
      .reverse()
      .filter((turn) => turn.role === "user")
      .map((turn) => parseShoppingRequest(turn.content))
      .find((parsed) => parsed.category)
    if (previous && hasAnyFilter(filters)) {
      filters = { ...previous, ...filters }
    }
  }

  if (!hasAnyFilter(filters)) {
    const { cards, matchedText } = await searchCatalog(countryCode, {
      query: message,
    })
    if (matchedText && cards.length) {
      emit({ type: "text", delta: "הנה כמה פריטים שיכולים להתאים:" })
      emit({ type: "component", component: { type: "product_list", products: cards } })
      return
    }
    emit({
      type: "text",
      delta:
        "היי! ספרו לי מה אתם מחפשים: סוג פריט, צבע, מידה או תקציב, ואמצא לכם פריטים מהמלאי.",
    })
    emit({
      type: "component",
      component: { type: "quick_replies", options: START_OPTIONS },
    })
    return
  }

  emit({ type: "status", text: "מחפש במלאי…" })
  const { cards } = await searchCatalog(countryCode, filters)

  if (cards.length) {
    const label = describe(filters)
    emit({
      type: "text",
      delta: label
        ? `הנה מה שמצאתי: ${label}.`
        : "הנה כמה פריטים שיכולים להתאים:",
    })
    emit({ type: "component", component: { type: "product_list", products: cards } })
    return
  }

  // Nothing matched every filter: keep the category, drop the rest.
  const relaxed = filters.category ? { category: filters.category } : {}
  const { cards: nearby } = await searchCatalog(countryCode, relaxed)
  if (nearby.length) {
    emit({
      type: "text",
      delta: `לא מצאתי ${describe(filters)} במלאי כרגע. אולי אחד מאלה יתאים:`,
    })
    emit({ type: "component", component: { type: "product_list", products: nearby } })
    return
  }

  emit({
    type: "text",
    delta: "לא מצאתי פריטים מתאימים כרגע. אפשר לנסות קטגוריה אחרת:",
  })
  emit({ type: "component", component: { type: "quick_replies", options: START_OPTIONS } })
}

/**
 * Reads shopping filters out of a Hebrew (or English) request without a
 * model. The stylist uses it when no AI model is configured or the model is
 * unavailable, so a shopper still gets real products.
 *
 * Kept free of path aliases and server imports so it can be unit tested
 * with plain Node (see `intent.test.ts`).
 */

export const CATEGORY_HANDLES = ["shirts", "sweatshirts", "pants", "shoes"] as const
export type CategoryHandle = (typeof CATEGORY_HANDLES)[number]

export type SearchFilters = {
  query?: string
  category?: CategoryHandle
  color?: string
  size?: string
  min_price?: number
  max_price?: number
}

const CATEGORY_WORDS: Array<[CategoryHandle, RegExp]> = [
  ["sweatshirts", /סווטשירט|סוויטשירט|קפוצ'?ון|הודי|hoodie|sweatshirt/i],
  ["shoes", /נעל|נעליים|סניקרס|סניקרז|sneaker|shoe/i],
  ["pants", /מכנס|טרנינג|שורט|ג'ינס|pants|shorts|jeans/i],
  ["shirts", /חולצ|טישירט|טי-?שירט|t-?shirt|shirt|tee/i],
]

const COLOR_WORDS: Array<[string, RegExp]> = [
  ["שחור", /שחור|שחורה|שחורים|שחורות|black/i],
  ["לבן", /לבן|לבנה|לבנים|לבנות|white/i],
]

const LETTER_SIZE = /(?:^|[\s,(])(?:מידה\s*)?(XS|S|M|L|XL|XXL)(?=$|[\s,.)!?])/i
const SHOE_SIZE = /מידה\s*(3[5-9]|4[0-8])|(?:^|\s)(3[5-9]|4[0-8])(?=\s*(?:$|[,.!?]|במידה))/

// "עד 200", "מתחת ל-300", "פחות מ 150", "תקציב של 800", "under 200".
const MAX_PRICE =
  /(?:עד|מתחת\s*ל-?|פחות\s*מ-?|תקציב(?:\s*של)?|לא\s*יותר\s*מ-?|under|below|max)\s*(\d{2,5})/i
// "מעל 100", "יותר מ 100", "from 100".
const MIN_PRICE = /(?:מעל|יותר\s*מ-?|לפחות|from|over|above)\s*(\d{2,5})/i
// "בין 100 ל-300", "100-300 ש"ח".
const PRICE_RANGE =
  /בין\s*(\d{2,5})\s*(?:-|עד|ל-?)\s*(\d{2,5})|(\d{2,5})\s*-\s*(\d{2,5})\s*(?:ש["״']?ח|₪|שקל)/

export function parseShoppingRequest(text: string): SearchFilters {
  const filters: SearchFilters = {}
  const input = text.trim()

  for (const [handle, pattern] of CATEGORY_WORDS) {
    if (pattern.test(input)) {
      filters.category = handle
      break
    }
  }

  for (const [color, pattern] of COLOR_WORDS) {
    if (pattern.test(input)) {
      filters.color = color
      break
    }
  }

  const range = input.match(PRICE_RANGE)
  if (range) {
    const a = Number(range[1] ?? range[3])
    const b = Number(range[2] ?? range[4])
    filters.min_price = Math.min(a, b)
    filters.max_price = Math.max(a, b)
  } else {
    const max = input.match(MAX_PRICE)
    if (max) filters.max_price = Number(max[1])
    const min = input.match(MIN_PRICE)
    if (min) filters.min_price = Number(min[1])
  }

  const shoeSize = input.match(SHOE_SIZE)
  const letterSize = input.match(LETTER_SIZE)
  if (shoeSize) {
    filters.size = shoeSize[1] ?? shoeSize[2]
  } else if (letterSize) {
    filters.size = letterSize[1].toUpperCase()
  }

  return filters
}

export function hasAnyFilter(filters: SearchFilters): boolean {
  return Object.values(filters).some((value) => value !== undefined)
}

import "server-only"

import { sdk } from "@lib/config"
import { getRegion } from "@lib/data/regions"
import { HttpTypes } from "@medusajs/types"
import { ProductCard } from "./protocol"
import { CategoryHandle, SearchFilters } from "./intent"

/**
 * Read-only catalog access for the stylist. Prices and stock always come
 * from Medusa here; the model only ever passes product ids around.
 *
 * The catalog is small, so search loads the region's products once and
 * filters them in memory. When the catalog grows this should move to the
 * search module (and, in Phase 5, pgvector).
 */

const PRODUCT_FIELDS = [
  "id",
  "title",
  "handle",
  "description",
  "thumbnail",
  "*categories",
  "*options",
  "*options.values",
  "*variants.calculated_price",
  "+variants.inventory_quantity",
  "+variants.manage_inventory",
  "+variants.allow_backorder",
  "*variants.options",
].join(",")

const MAX_CATALOG = 200

type CatalogContext = { regionId: string; currencyCode: string }

async function regionContext(countryCode: string): Promise<CatalogContext> {
  const region = await getRegion(countryCode)
  if (!region) {
    throw new Error(`No region for country ${countryCode}`)
  }
  return { regionId: region.id, currencyCode: region.currency_code }
}

async function fetchProducts(
  ctx: CatalogContext,
  query: Record<string, unknown> = {}
): Promise<HttpTypes.StoreProduct[]> {
  const { products } = await sdk.client.fetch<{
    products: HttpTypes.StoreProduct[]
  }>("/store/products", {
    method: "GET",
    query: {
      region_id: ctx.regionId,
      fields: PRODUCT_FIELDS,
      limit: MAX_CATALOG,
      ...query,
    },
    next: { tags: ["products"], revalidate: 60 },
  })
  return products
}

function variantInStock(variant: HttpTypes.StoreProductVariant): boolean {
  if (!variant.manage_inventory || variant.allow_backorder) return true
  return (variant.inventory_quantity ?? 0) > 0
}

function variantPrice(variant: HttpTypes.StoreProductVariant): number | null {
  const amount = variant.calculated_price?.calculated_amount
  return typeof amount === "number" ? amount : null
}

const LETTER_SIZES = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"]

// Sizes in wearing order (S, M, L or 38, 39, 40); other values keep theirs.
function sortValues(values: string[]): string[] {
  const rank = (value: string) => {
    const letter = LETTER_SIZES.indexOf(value.toUpperCase())
    if (letter >= 0) return letter
    const number = Number(value)
    return Number.isFinite(number) ? 100 + number : null
  }
  if (!values.every((value) => rank(value) !== null)) return values
  return [...values].sort((a, b) => rank(a)! - rank(b)!)
}

export function toProductCard(
  product: HttpTypes.StoreProduct,
  currencyCode: string
): ProductCard {
  const optionTitles = new Map(
    (product.options ?? []).map((option) => [option.id, option.title])
  )
  const variants = (product.variants ?? []).map((variant) => {
    const options: Record<string, string> = {}
    for (const value of variant.options ?? []) {
      const title = value.option_id ? optionTitles.get(value.option_id) : null
      if (title) options[title] = value.value
    }
    return {
      id: variant.id,
      options,
      in_stock: variantInStock(variant),
      price: variantPrice(variant),
    }
  })
  const prices = variants
    .map((variant) => variant.price)
    .filter((price): price is number => price !== null)

  return {
    id: product.id,
    handle: product.handle ?? "",
    title: product.title ?? "",
    thumbnail: product.thumbnail ?? null,
    currency_code: currencyCode,
    price: prices.length ? Math.min(...prices) : null,
    options: (product.options ?? []).map((option) => ({
      title: option.title ?? "",
      values: sortValues((option.values ?? []).map((value) => value.value)),
    })),
    variants,
  }
}

function categoryHandles(product: HttpTypes.StoreProduct): string[] {
  return (product.categories ?? []).map((category) => category.handle)
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/["'״׳`]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
}

// Hebrew attaches prepositions and articles to words (ה, ו, ב, ל, מ, ש).
// Matching a token with or without one such prefix is a cheap stand-in for
// real Hebrew search until the search module handles it.
function tokenMatches(haystack: string, token: string): boolean {
  if (haystack.includes(token)) return true
  if (token.length > 3 && /^[הובלמש]/.test(token)) {
    return haystack.includes(token.slice(1))
  }
  return false
}

function textScore(product: HttpTypes.StoreProduct, query: string): number {
  const haystack = normalize(
    [
      product.title,
      product.description,
      ...(product.categories ?? []).map((category) => category.name),
    ].join(" ")
  )
  return normalize(query)
    .split(/\s+/)
    .filter((token) => token.length >= 2)
    .reduce((score, token) => score + (tokenMatches(haystack, token) ? 1 : 0), 0)
}

function matchesVariantFilters(card: ProductCard, filters: SearchFilters) {
  return card.variants.some((variant) => {
    if (!variant.in_stock) return false
    const values = Object.values(variant.options)
    if (filters.color && !values.includes(filters.color)) return false
    if (filters.size && !values.includes(filters.size)) return false
    if (variant.price === null) return false
    if (filters.max_price !== undefined && variant.price > filters.max_price)
      return false
    if (filters.min_price !== undefined && variant.price < filters.min_price)
      return false
    return true
  })
}

export type SearchResult = {
  cards: ProductCard[]
  // Whether the free-text query matched anything (false without a query).
  matchedText: boolean
  categories: Record<string, string[]>
  descriptions: Record<string, string>
}

export async function searchCatalog(
  countryCode: string,
  filters: SearchFilters,
  limit = 6
): Promise<SearchResult> {
  const ctx = await regionContext(countryCode)
  const products = await fetchProducts(ctx)

  const ranked = products
    .filter(
      (product) =>
        !filters.category ||
        categoryHandles(product).includes(filters.category as CategoryHandle)
    )
    .map((product) => ({
      product,
      card: toProductCard(product, ctx.currencyCode),
      score: filters.query ? textScore(product, filters.query) : 0,
    }))
    .filter(({ card }) => matchesVariantFilters(card, filters))

  // A free-text query narrows results only when something matches it; a
  // query in words the catalog doesn't use shouldn't hide the filtered set.
  const anyTextMatch = ranked.some(({ score }) => score > 0)
  const results = (anyTextMatch ? ranked.filter(({ score }) => score > 0) : ranked)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)

  return {
    cards: results.map(({ card }) => card),
    matchedText: anyTextMatch,
    categories: Object.fromEntries(
      results.map(({ product }) => [product.id, categoryHandles(product)])
    ),
    descriptions: Object.fromEntries(
      results.map(({ product }) => [product.id, product.description ?? ""])
    ),
  }
}

export async function getProductCards(
  countryCode: string,
  ids: string[]
): Promise<ProductCard[]> {
  if (!ids.length) return []
  const ctx = await regionContext(countryCode)
  const products = await fetchProducts(ctx, { id: ids })
  const byId = new Map(products.map((product) => [product.id, product]))
  // Keep the order the stylist chose.
  return ids
    .map((id) => byId.get(id))
    .filter((product): product is HttpTypes.StoreProduct => Boolean(product))
    .map((product) => toProductCard(product, ctx.currencyCode))
}

export async function getProductDetails(countryCode: string, id: string) {
  const ctx = await regionContext(countryCode)
  const [product] = await fetchProducts(ctx, { id: [id] })
  if (!product) return null
  return {
    card: toProductCard(product, ctx.currencyCode),
    description: product.description ?? "",
    categories: categoryHandles(product),
  }
}

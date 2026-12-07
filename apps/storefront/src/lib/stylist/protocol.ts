import { z } from "zod"

/**
 * The contract between the stylist API and the chat UI. The model never
 * produces UI: it picks from these component types, the server fills them
 * with data from Medusa, and the UI maps each type to a fixed React
 * component (see `modules/stylist`).
 */

export const MAX_MESSAGE_CHARS = 1000
export const MAX_HISTORY_MESSAGES = 12

export const ChatTurnSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(4000),
})
export type ChatTurn = z.infer<typeof ChatTurnSchema>

export const StylistRequestSchema = z.object({
  countryCode: z.string().regex(/^[a-z]{2}$/),
  message: z.string().trim().min(1).max(MAX_MESSAGE_CHARS),
  history: z.array(ChatTurnSchema).max(MAX_HISTORY_MESSAGES).default([]),
})
export type StylistRequest = z.infer<typeof StylistRequestSchema>

export const ProductOptionSchema = z.object({
  title: z.string(),
  values: z.array(z.string()),
})

export const ProductVariantCardSchema = z.object({
  id: z.string(),
  // Option title -> value, e.g. { "מידה": "M", "צבע": "שחור" }.
  options: z.record(z.string(), z.string()),
  in_stock: z.boolean(),
  price: z.number().nullable(),
})

export const ProductCardSchema = z.object({
  id: z.string(),
  handle: z.string(),
  title: z.string(),
  thumbnail: z.string().nullable(),
  currency_code: z.string(),
  // Lowest price across variants, from Medusa, never from the model.
  price: z.number().nullable(),
  options: z.array(ProductOptionSchema),
  variants: z.array(ProductVariantCardSchema),
})
export type ProductCard = z.infer<typeof ProductCardSchema>

export const StylistComponentSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("product_list"),
    title: z.string().max(80).optional(),
    products: z.array(ProductCardSchema).min(1).max(8),
  }),
  z.object({
    type: z.literal("quick_replies"),
    options: z.array(z.string().min(1).max(40)).min(1).max(4),
  }),
])
export type StylistComponent = z.infer<typeof StylistComponentSchema>

export const StylistEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("status"), text: z.string() }),
  z.object({ type: z.literal("text"), delta: z.string() }),
  z.object({ type: z.literal("component"), component: StylistComponentSchema }),
  z.object({ type: z.literal("error"), message: z.string() }),
  z.object({ type: z.literal("done"), mode: z.enum(["ai", "basic"]) }),
])
export type StylistEvent = z.infer<typeof StylistEventSchema>

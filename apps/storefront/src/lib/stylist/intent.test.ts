import { test } from "node:test"
import assert from "node:assert/strict"
import { parseShoppingRequest, hasAnyFilter } from "./intent.ts"

test("category, color and budget in Hebrew", () => {
  assert.deepEqual(parseShoppingRequest("אני מחפש חולצה שחורה עד 100 ש״ח"), {
    category: "shirts",
    color: "שחור",
    max_price: 100,
  })
})

test("hoodie maps to sweatshirts", () => {
  assert.equal(parseShoppingRequest("יש לכם קפוצ'ון?").category, "sweatshirts")
})

test("shorts and sweatpants map to pants", () => {
  assert.equal(parseShoppingRequest("מכנסיים קצרים לקיץ").category, "pants")
  assert.equal(parseShoppingRequest("טרנינג נוח").category, "pants")
})

test("shoe size and letter size", () => {
  assert.equal(parseShoppingRequest("סניקרס לבנות מידה 42").size, "42")
  assert.equal(parseShoppingRequest("חולצה במידה M").size, "M")
  assert.equal(parseShoppingRequest("חולצה xl").size, "XL")
})

test("price range", () => {
  const f = parseShoppingRequest("משהו בין 100 ל-300")
  assert.equal(f.min_price, 100)
  assert.equal(f.max_price, 300)
  const g = parseShoppingRequest("נעליים 200-400 ש\"ח")
  assert.equal(g.min_price, 200)
  assert.equal(g.max_price, 400)
})

test("budget phrasing from the spec", () => {
  const f = parseShoppingRequest("Outfit לחתונה בקיץ, בתקציב של 800 ש״ח")
  assert.equal(f.max_price, 800)
})

test("no filters in small talk", () => {
  assert.equal(hasAnyFilter(parseShoppingRequest("שלום, מה שלומך?")), false)
})

#!/usr/bin/env node
/**
 * Smoke test for the stylist API (POST /api/stylist) against a running
 * storefront and backend with the seed catalog.
 *
 *   STOREFRONT_URL   default http://localhost:8000
 *   EXPECT_MODE      "basic" (no model) or "ai" (with mock-anthropic-server)
 *   MOCK_ANTHROPIC_URL  when EXPECT_MODE=ai, default http://localhost:4020
 */
import assert from "node:assert/strict"

const STOREFRONT_URL = process.env.STOREFRONT_URL ?? "http://localhost:8000"
const EXPECT_MODE = process.env.EXPECT_MODE ?? "basic"
const MOCK_ANTHROPIC_URL = process.env.MOCK_ANTHROPIC_URL ?? "http://localhost:4020"

async function ask(message, history = []) {
  const res = await fetch(`${STOREFRONT_URL}/api/stylist`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ countryCode: "il", message, history }),
  })
  assert.equal(res.status, 200, `stylist returned ${res.status}`)
  const events = (await res.text())
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line))
  const done = events.at(-1)
  assert.equal(done.type, "done", "stream must end with done")
  assert.ok(!events.some((e) => e.type === "error"), `error event: ${JSON.stringify(events)}`)
  return {
    mode: done.mode,
    text: events.filter((e) => e.type === "text").map((e) => e.delta).join(""),
    products: events
      .filter((e) => e.type === "component" && e.component.type === "product_list")
      .flatMap((e) => e.component.products),
    replies: events
      .filter((e) => e.type === "component" && e.component.type === "quick_replies")
      .flatMap((e) => e.component.options),
  }
}

async function checkValidation() {
  const res = await fetch(`${STOREFRONT_URL}/api/stylist`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ countryCode: "il", message: "x".repeat(5000) }),
  })
  assert.equal(res.status, 400, "over-long messages are rejected")
  console.log("✓ invalid requests are rejected")
}

function checkShirt(product) {
  assert.equal(product.handle, "basic-tee")
  // The price comes from Medusa (seed: 89 ILS incl. VAT), never from the model.
  assert.equal(product.price, 89)
  assert.equal(product.currency_code, "ils")
  const black = product.variants.filter((v) => v.options["צבע"] === "שחור")
  assert.ok(black.length > 0 && black.every((v) => typeof v.id === "string"))
}

async function basic() {
  const shirt = await ask("חולצה שחורה במידה M עד 100 ש״ח")
  assert.equal(shirt.mode, "basic")
  assert.equal(shirt.products.length, 1, "one shirt matches")
  checkShirt(shirt.products[0])
  console.log("✓ filters by category, color, size and budget")

  const shoes = await ask("סניקרס לבנות מידה 42")
  assert.deepEqual(
    shoes.products.map((p) => p.handle),
    ["white-sneakers"]
  )
  console.log("✓ finds shoes by size")

  const followUp = await ask("ובמידה XL?", [
    { role: "user", content: "אני מחפש סווטשירט" },
    { role: "assistant", content: "הנה מה שמצאתי" },
  ])
  assert.deepEqual(
    followUp.products.map((p) => p.handle),
    ["hoodie"],
    "a follow-up keeps the earlier category"
  )
  console.log("✓ follow-ups keep the earlier category")

  const hello = await ask("שלום")
  assert.equal(hello.products.length, 0)
  assert.ok(hello.replies.length > 0, "small talk offers categories")
  console.log("✓ small talk gets category suggestions")
}

async function ai() {
  await fetch(`${MOCK_ANTHROPIC_URL}/requests`) // fail fast if the mock is down
  const result = await ask("אני מחפש חולצה שחורה")
  assert.equal(result.mode, "ai", "the model answered, not the fallback")
  assert.equal(result.products.length, 1)
  checkShirt(result.products[0])
  assert.match(result.text, /חולצה שחורה/)

  const requests = await (await fetch(`${MOCK_ANTHROPIC_URL}/requests`)).json()
  const [first, second] = requests.slice(-3)
  assert.deepEqual(
    first.tools.map((t) => t.name).sort(),
    ["get_product", "search_products", "show_products", "suggest_replies"]
  )
  assert.equal(first.fallbacks, "default")
  const toolResult = second.messages.at(-1).content[0]
  assert.equal(toolResult.type, "tool_result")
  assert.ok(!toolResult.is_error, "search succeeded")
  console.log("✓ AI stylist searched, showed a real product and answered")

  // An id the model never got from a search must not reach the screen.
  const fake = await ask("תראה לי מוצר מזויף")
  assert.equal(fake.products.length, 0)
  const after = await (await fetch(`${MOCK_ANTHROPIC_URL}/requests`)).json()
  const rejected = after.at(-1).messages.at(-1).content[0]
  assert.equal(rejected.type, "tool_result")
  assert.equal(rejected.is_error, true)
  console.log("✓ invented product ids are rejected")
}

await checkValidation()
if (EXPECT_MODE === "ai") {
  await ai()
} else {
  await basic()
}
console.log(`Stylist smoke test passed (${EXPECT_MODE} mode).`)

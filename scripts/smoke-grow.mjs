// End-to-end test of Grow payments against a running backend that points at
// scripts/mock-grow-server.mjs (GROW_API_URL=http://localhost:4010).
//
//   MEDUSA_PUBLISHABLE_KEY=pk_... node scripts/smoke-grow.mjs

const BASE = process.env.MEDUSA_BACKEND_URL ?? "http://localhost:9000"
const MOCK = process.env.MOCK_GROW_URL ?? "http://localhost:4010"
const KEY = process.env.MEDUSA_PUBLISHABLE_KEY
if (!KEY) {
  console.error("Set MEDUSA_PUBLISHABLE_KEY")
  process.exit(1)
}

async function api(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: body ? "POST" : "GET",
    headers: { "content-type": "application/json", "x-publishable-api-key": KEY },
    body: body ? JSON.stringify(body) : undefined,
  })
  const json = await res.json()
  if (!res.ok) {
    throw new Error(`${path} -> ${res.status}: ${JSON.stringify(json)}`)
  }
  return json
}

function check(condition, message) {
  if (!condition) {
    throw new Error(`FAILED: ${message}`)
  }
  console.log(`ok - ${message}`)
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function readyCart(region, variant) {
  let { cart } = await api("/store/carts", { region_id: region.id })
  ;({ cart } = await api(`/store/carts/${cart.id}/line-items`, { variant_id: variant.id, quantity: 1 }))
  ;({ cart } = await api(`/store/carts/${cart.id}`, {
    email: "grow-test@example.com",
    shipping_address: {
      first_name: "ישראל", last_name: "ישראלי", address_1: "Herzl 1", city: "Haifa",
      postal_code: "3100000", country_code: "il", phone: "0501234567",
    },
  }))
  const { shipping_options } = await api(`/store/shipping-options?cart_id=${cart.id}`)
  ;({ cart } = await api(`/store/carts/${cart.id}/shipping-methods`, {
    option_id: shipping_options.find((o) => o.type?.code === "standard").id,
  }))
  return cart
}

async function startGrow(cart) {
  const { payment_collection } = await api("/store/payment-collections", { cart_id: cart.id })
  const res = await api(`/store/payment-collections/${payment_collection.id}/payment-sessions`, {
    provider_id: "pp_grow_grow",
    data: {
      payer: { full_name: "ישראל ישראלי", phone: "050-1234567", email: "grow-test@example.com" },
      cart_id: cart.id,
      country_code: "il",
      amount: 1, // must be ignored: the amount comes from the cart
    },
  })
  return res.payment_collection.payment_sessions.find((s) => s.provider_id === "pp_grow_grow")
}

const { regions } = await api("/store/regions?fields=*payment_providers")
const region = regions.find((r) => r.currency_code === "ils")
check(region.payment_providers.some((p) => p.id === "pp_grow_grow"), "Grow is offered in the Israel region")

const { products } = await api(`/store/products?region_id=${region.id}&handle=hoodie&fields=+variants.inventory_quantity`)
const variant = products[0].variants.find((v) => v.inventory_quantity > 0)

// 1. Paying on Grow's page: the notification completes the order even if the shopper never returns.
const cart = await readyCart(region, variant)
const session = await startGrow(cart)
check(session.data.url?.startsWith(MOCK), "a Grow payment link is created")
check(session.amount === 229 && session.data.amount === 229, `the Grow amount is the cart total, 229 (got ${session.data.amount})`)
const state = await (await fetch(`${MOCK}/state/${session.data.process_id}`)).json()
check(state.fields.sum === "229.00", "Grow was asked to charge 229.00")
check(state.fields.successUrl.endsWith(`/api/grow/return?cart_id=${cart.id}&country_code=il`), "the return URL points back to this cart")

await fetch(`${MOCK}/pay/${session.data.process_id}`, { method: "POST" })
let order
for (let i = 0; i < 20 && !order; i++) {
  await sleep(1000)
  const { cart: after } = await api(`/store/carts/${cart.id}?fields=completed_at`)
  if (after.completed_at) {
    order = true
  }
}
check(order, "Grow's notification completed the order")
const approved = await (await fetch(`${MOCK}/state/${session.data.process_id}`)).json()
check(approved.approved, "the backend acknowledged the transaction with approveTransaction")

// 2. The shopper's return to the store completes the same cart again: it must give back the same order.
const completed = await api(`/store/carts/${cart.id}/complete`, {})
check(completed.type === "order", "completing again after the notification returns the order")

// 3. Without payment, checkout must not complete.
const cart2 = await readyCart(region, variant)
const session2 = await startGrow(cart2)
const unpaid = await api(`/store/carts/${cart2.id}/complete`, {}).catch((e) => ({ error: e.message }))
check(unpaid.type !== "order", "an unpaid Grow session does not create an order")

// 4. A forged notification naming that unpaid session must not complete it.
const forged = new URLSearchParams({
  "data[processId]": session.data.process_id, // a real, paid process from another cart
  "data[processToken]": session.data.process_token,
  "data[statusCode]": "2",
  "data[sum]": "229",
  "data[customFields][cField1]": session2.id,
})
await fetch(`${BASE}/hooks/payment/grow_grow`, { method: "POST", body: forged })
await sleep(8000)
const { cart: still } = await api(`/store/carts/${cart2.id}?fields=completed_at`)
check(!still.completed_at, "a forged notification pointing at another session does not complete it")

console.log("All Grow checks passed.")

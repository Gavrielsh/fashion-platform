// End-to-end smoke test of the purchase flow against a running backend.
// It buys one item through the Store API, the same way the storefront does,
// and checks prices, VAT and stock along the way.
//
//   MEDUSA_PUBLISHABLE_KEY=pk_... node scripts/smoke-checkout.mjs
//
// Optional: MEDUSA_BACKEND_URL (default http://localhost:9000)

const BASE = process.env.MEDUSA_BACKEND_URL ?? "http://localhost:9000"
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

const { regions } = await api("/store/regions")
const region = regions.find((r) => r.currency_code === "ils")
check(region, "an ILS region exists")

const { products } = await api(
  `/store/products?region_id=${region.id}&handle=basic-tee&fields=*variants.calculated_price,+variants.inventory_quantity`
)
const variant = products[0].variants.find((v) => v.inventory_quantity > 0)
check(variant, "basic-tee has a variant in stock")
check(variant.calculated_price.calculated_amount === 89, "price is 89 ILS")

let { cart } = await api("/store/carts", { region_id: region.id })
;({ cart } = await api(`/store/carts/${cart.id}/line-items`, { variant_id: variant.id, quantity: 2 }))
check(cart.items.length === 1 && cart.items[0].quantity === 2, "two units added to the cart")

;({ cart } = await api(`/store/carts/${cart.id}`, {
  email: "smoke-test@example.com",
  shipping_address: {
    first_name: "Test",
    last_name: "Buyer",
    address_1: "Rothschild 1",
    city: "Tel Aviv",
    postal_code: "6688101",
    country_code: "il",
    phone: "0500000000",
  },
}))

const { shipping_options } = await api(`/store/shipping-options?cart_id=${cart.id}`)
const standard = shipping_options.find((o) => o.type?.code === "standard")
check(standard, "standard shipping is offered for Israel")
;({ cart } = await api(`/store/carts/${cart.id}/shipping-methods`, { option_id: standard.id }))

// Prices include VAT: 2 x 89 + 30 shipping = 208, of which VAT at 18% is 208 * 18 / 118.
check(cart.total === 208, `cart total is 208 ILS including VAT (got ${cart.total})`)
check(Math.abs(cart.tax_total - (208 * 18) / 118) < 0.01, `VAT is 18% included (got ${cart.tax_total})`)

const { payment_collection } = await api("/store/payment-collections", { cart_id: cart.id })
await api(`/store/payment-collections/${payment_collection.id}/payment-sessions`, {
  provider_id: "pp_system_default",
})

const completed = await api(`/store/carts/${cart.id}/complete`, {})
check(completed.type === "order", "checkout completes and creates an order")
console.log(`order ${completed.order.id}, display id ${completed.order.display_id}`)

const after = await api(
  `/store/products?region_id=${region.id}&handle=basic-tee&fields=+variants.inventory_quantity`
)
const afterQty = after.products[0].variants.find((v) => v.id === variant.id).inventory_quantity
check(afterQty === variant.inventory_quantity - 2, `stock went down by 2 (${variant.inventory_quantity} -> ${afterQty})`)

// Overselling guard: asking for more than is in stock must be refused.
const { cart: cart2 } = await api("/store/carts", { region_id: region.id })
let refused = false
try {
  await api(`/store/carts/${cart2.id}/line-items`, { variant_id: variant.id, quantity: afterQty + 1 })
} catch {
  refused = true
}
check(refused, "adding more than the available stock is refused")

console.log("All checks passed.")

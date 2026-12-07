import { placeOrder } from "@lib/data/cart"
import { setCartId } from "@lib/data/cookies"
import { unstable_rethrow } from "next/navigation"
import { NextRequest, NextResponse } from "next/server"

const CART_ID = /^cart_[A-Za-z0-9]+$/
const COUNTRY_CODE = /^[a-z]{2}$/

/**
 * Grow sends the shopper here after a successful payment. Nothing in the URL
 * is proof of payment: placing the order makes the backend ask Grow whether
 * this cart's payment was made in full. If Grow's server-to-server
 * notification already placed the order, completing again returns it.
 */
export async function GET(req: NextRequest) {
  const { origin, searchParams } = req.nextUrl
  const cartId = searchParams.get("cart_id") ?? ""
  const countryCode = searchParams.get("country_code") ?? ""
  const prefix = COUNTRY_CODE.test(countryCode) ? `/${countryCode}` : ""

  if (!CART_ID.test(cartId)) {
    return NextResponse.redirect(`${origin}${prefix}/cart`)
  }

  await setCartId(cartId)

  try {
    // Redirects to the order confirmation when the order is placed.
    await placeOrder(cartId)
  } catch (error) {
    unstable_rethrow(error)
  }

  return NextResponse.redirect(
    `${origin}${prefix}/checkout?step=payment&error=payment_not_confirmed`
  )
}

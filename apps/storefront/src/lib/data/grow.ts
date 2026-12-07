"use server"

import { initiatePaymentSession, retrieveCart } from "./cart"

const GROW_PROVIDER_ID = "pp_grow_grow"

/**
 * Opens a Grow payment session for the current cart and returns the URL of
 * Grow's payment page. The amount is taken from the cart by the backend; the
 * storefront only sends who is paying and where to come back to.
 *
 * Call it right before sending the shopper to Grow: a Grow link expires after
 * 10 minutes, and a new session always matches the latest cart total.
 */
export async function startGrowPayment(countryCode: string): Promise<string> {
  const cart = await retrieveCart(undefined, "id,email,*billing_address,*shipping_address")
  if (!cart) {
    throw new Error("העגלה לא נמצאה")
  }

  const address = cart.billing_address?.phone ? cart.billing_address : cart.shipping_address
  const fullName = [address?.first_name, address?.last_name].filter(Boolean).join(" ")

  const { payment_collection } = await initiatePaymentSession(cart, {
    provider_id: GROW_PROVIDER_ID,
    data: {
      payer: {
        full_name: fullName,
        phone: address?.phone ?? "",
        email: cart.email ?? "",
      },
      cart_id: cart.id,
      country_code: countryCode,
    },
  })

  const session = payment_collection?.payment_sessions?.find(
    (s) => s.provider_id === GROW_PROVIDER_ID
  )
  const url = session?.data?.url
  if (typeof url !== "string") {
    throw new Error("לא ניתן לפתוח את עמוד התשלום. נסו שוב.")
  }
  return url
}

"use client"

import { startGrowPayment } from "@lib/data/grow"
import { Button } from "@modules/common/components/ui"
import { useParams } from "next/navigation"
import { useState } from "react"
import ErrorMessage from "../error-message"

/**
 * Sends the shopper to Grow's payment page. Grow brings them back to
 * /api/grow/return, which places the order once the backend has confirmed
 * the payment with Grow.
 */
const GrowPaymentButton = ({
  notReady,
  "data-testid": dataTestId,
}: {
  notReady: boolean
  "data-testid"?: string
}) => {
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const { countryCode } = useParams<{ countryCode: string }>()

  const handlePayment = async () => {
    setSubmitting(true)
    setErrorMessage(null)
    try {
      // A fresh session, so the link is valid and matches the final total.
      const url = await startGrowPayment(countryCode)
      window.location.assign(url)
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : String(err))
      setSubmitting(false)
    }
  }

  return (
    <>
      <Button
        disabled={notReady}
        isLoading={submitting}
        onClick={handlePayment}
        size="large"
        data-testid={dataTestId ?? "submit-order-button"}
      >
        מעבר לתשלום מאובטח
      </Button>
      <ErrorMessage error={errorMessage} data-testid="grow-payment-error-message" />
    </>
  )
}

export default GrowPaymentButton

/**
 * Minimal client for the Grow (formerly Meshulam) "light server" payments API.
 * Docs: https://developers.grow.business/reference/the-process
 *
 * Every call is a server-side POST with a multipart form body. Grow answers
 * `{ status: 1, err: "", data }` on success and `{ status: 0, err: { id, message } }`
 * on failure.
 */

export const GROW_SANDBOX_URL = "https://sandbox.meshulam.co.il/api/light/server/1.0"

/** `statusCode` Grow reports for a transaction that was charged ("שולם"). */
export const GROW_PAID_STATUS_CODE = "2"

export type GrowCredentials = {
  apiUrl: string
  userId: string
  pageCode: string
}

export type GrowTransaction = {
  transactionId: string
  transactionToken: string
  asmachta?: string
  statusCode: string
  status?: string
  sum: string | number
  cardSuffix?: string
  cardBrand?: string
  paymentsNum?: string | number
  allPaymentsNum?: string | number
  [key: string]: unknown
}

export type GrowProcessInfo = {
  processId: string
  processToken: string
  transactions?: GrowTransaction[]
  [key: string]: unknown
}

export type CreateProcessInput = {
  sum: number
  description: string
  successUrl: string
  cancelUrl: string
  notifyUrl?: string
  fullName: string
  phone: string
  email?: string
  customFields?: Record<string, string>
}

export type CreateProcessResult = {
  processId: string
  processToken: string
  url: string
}

export class GrowApiError extends Error {
  constructor(
    message: string,
    readonly code?: number | string
  ) {
    super(message)
    this.name = "GrowApiError"
  }
}

type FetchLike = typeof fetch

export class GrowClient {
  constructor(
    private readonly credentials: GrowCredentials,
    private readonly fetchImpl: FetchLike = fetch
  ) {}

  async createPaymentProcess(input: CreateProcessInput): Promise<CreateProcessResult> {
    const fields: Record<string, string> = {
      pageCode: this.credentials.pageCode,
      userId: this.credentials.userId,
      chargeType: "1",
      sum: input.sum.toFixed(2),
      successUrl: input.successUrl,
      cancelUrl: input.cancelUrl,
      description: input.description,
      "pageField[fullName]": input.fullName,
      "pageField[phone]": input.phone,
    }
    if (input.email) {
      fields["pageField[email]"] = input.email
    }
    if (input.notifyUrl) {
      fields.notifyUrl = input.notifyUrl
    }
    for (const [key, value] of Object.entries(input.customFields ?? {})) {
      fields[key] = value
    }
    return this.call<CreateProcessResult>("createPaymentProcess", fields)
  }

  async getPaymentProcessInfo(processId: string, processToken: string): Promise<GrowProcessInfo> {
    return this.call<GrowProcessInfo>("getPaymentProcessInfo", {
      pageCode: this.credentials.pageCode,
      processId,
      processToken,
    })
  }

  /** Acknowledges a server-to-server notification. Grow charges whether or not this succeeds. */
  async approveTransaction(transaction: Record<string, unknown>): Promise<void> {
    const fields: Record<string, string> = { pageCode: this.credentials.pageCode }
    for (const [key, value] of Object.entries(transaction)) {
      if (value !== null && value !== undefined && typeof value !== "object") {
        fields[key] = String(value)
      }
    }
    await this.call("approveTransaction", fields)
  }

  async refundTransaction(input: {
    transactionId: string
    transactionToken: string
    refundSum: number
  }): Promise<unknown> {
    return this.call("refundTransaction", {
      userId: this.credentials.userId,
      pageCode: this.credentials.pageCode,
      transactionId: input.transactionId,
      transactionToken: input.transactionToken,
      refundSum: input.refundSum.toFixed(2),
    })
  }

  private async call<T>(method: string, fields: Record<string, string>): Promise<T> {
    const body = new FormData()
    for (const [key, value] of Object.entries(fields)) {
      body.append(key, value)
    }

    const response = await this.fetchImpl(`${this.credentials.apiUrl}/${method}`, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(15_000),
    })

    if (!response.ok) {
      throw new GrowApiError(`Grow ${method} failed with HTTP ${response.status}`, response.status)
    }

    const json = (await response.json()) as {
      status: number | string
      err?: { id?: number; message?: string } | string
      data?: T | ""
    }

    if (Number(json.status) !== 1 || !json.data) {
      const err = typeof json.err === "object" ? json.err : undefined
      throw new GrowApiError(
        `Grow ${method} failed: ${err?.message ?? "unknown error"}`,
        err?.id
      )
    }

    return json.data
  }
}

/** Finds the charged transaction in a process, if there is one. */
export function findPaidTransaction(info: GrowProcessInfo): GrowTransaction | undefined {
  return info.transactions?.find((t) => String(t.statusCode) === GROW_PAID_STATUS_CODE)
}

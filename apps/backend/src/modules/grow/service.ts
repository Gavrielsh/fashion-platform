import {
  AbstractPaymentProvider,
  BigNumber,
  MedusaError,
  PaymentActions,
} from "@medusajs/framework/utils"
import type {
  AuthorizePaymentInput,
  AuthorizePaymentOutput,
  CancelPaymentInput,
  CancelPaymentOutput,
  CapturePaymentInput,
  CapturePaymentOutput,
  DeletePaymentInput,
  DeletePaymentOutput,
  GetPaymentStatusInput,
  GetPaymentStatusOutput,
  InitiatePaymentInput,
  InitiatePaymentOutput,
  Logger,
  ProviderWebhookPayload,
  RefundPaymentInput,
  RefundPaymentOutput,
  RetrievePaymentInput,
  RetrievePaymentOutput,
  UpdatePaymentInput,
  UpdatePaymentOutput,
  WebhookActionResult,
} from "@medusajs/framework/types"
import {
  findPaidTransaction,
  GROW_SANDBOX_URL,
  GrowClient,
  type GrowProcessInfo,
} from "./client"
import {
  cleanText,
  normalizeIsraeliMobile,
  readWebhookFields,
  sumsMatch,
} from "./utils"

export type GrowOptions = {
  /** Grow business id, from Grow onboarding. Separate values for sandbox and production. */
  userId?: string
  /** Grow payment page code, from Grow onboarding. */
  pageCode?: string
  /** API base URL. Defaults to the sandbox; Grow gives the production URL after certification. */
  apiUrl?: string
  /** Public HTTPS URL of the storefront. Grow refuses localhost for return URLs. */
  storefrontUrl?: string
  /** Public HTTPS URL of this backend, for Grow's server-to-server notifications. */
  backendUrl?: string
  /** Text shown to the payer on Grow's page. */
  description?: string
}

type InjectedDependencies = {
  logger: Logger
}

/**
 * Data this provider keeps on the payment session. Everything here is written
 * by the provider itself; storefront input only ever lands under `client`
 * (Medusa enforces that), and the provider never trusts it for amounts.
 */
type GrowSessionData = {
  session_id?: string
  amount?: number
  currency_code?: string
  process_id?: string
  process_token?: string
  url?: string
  payer?: { full_name: string; phone: string; email?: string }
  return?: { cart_id: string; country_code: string }
  transaction_id?: string
  transaction_token?: string
  asmachta?: string
  card_suffix?: string
  card_brand?: string
}

const CART_ID = /^cart_[A-Za-z0-9]+$/
const COUNTRY_CODE = /^[a-z]{2}$/

class GrowPaymentProviderService extends AbstractPaymentProvider<GrowOptions> {
  static identifier = "grow"

  protected readonly logger: Logger
  protected readonly options: GrowOptions
  protected client: GrowClient

  static validateOptions(options: Record<string, unknown>) {
    for (const key of ["storefrontUrl", "backendUrl"]) {
      const value = options[key]
      if (value !== undefined && typeof value !== "string") {
        throw new MedusaError(MedusaError.Types.INVALID_DATA, `Grow option ${key} must be a URL string`)
      }
    }
  }

  constructor(container: InjectedDependencies, options: GrowOptions) {
    super(container, options)
    this.logger = container.logger
    this.options = options
    this.client = new GrowClient({
      apiUrl: options.apiUrl || GROW_SANDBOX_URL,
      userId: options.userId ?? "",
      pageCode: options.pageCode ?? "",
    })
  }

  async initiatePayment(input: InitiatePaymentInput): Promise<InitiatePaymentOutput> {
    const data = (input.data ?? {}) as Record<string, unknown>
    const sessionId = typeof data.session_id === "string" ? data.session_id : undefined

    const created = await this.createProcess({
      sessionId,
      amount: new BigNumber(input.amount).numeric,
      currencyCode: input.currency_code,
      payer: this.readPayer(data, input),
      returnTo: this.readReturn(data),
    })

    return { id: created.process_id!, status: "pending", data: created }
  }

  async updatePayment(input: UpdatePaymentInput): Promise<UpdatePaymentOutput> {
    const current = (input.data ?? {}) as GrowSessionData
    const amount = new BigNumber(input.amount).numeric

    if (current.process_id && sumsMatch(current.amount, amount) && !current.transaction_id) {
      return { status: "pending", data: current }
    }

    // The amount changed (or the old link expired): Grow links can't be edited, so open a new process.
    const created = await this.createProcess({
      sessionId: current.session_id,
      amount,
      currencyCode: input.currency_code,
      payer: current.payer ? { fullName: current.payer.full_name, phone: current.payer.phone, email: current.payer.email } : this.readPayer(input.data ?? {}, input),
      returnTo: current.return ? { cartId: current.return.cart_id, countryCode: current.return.country_code } : undefined,
    })
    return { status: "pending", data: created }
  }

  async authorizePayment(input: AuthorizePaymentInput): Promise<AuthorizePaymentOutput> {
    const data = (input.data ?? {}) as GrowSessionData
    const verified = await this.verifyPaid(data)
    if (!verified) {
      return { status: "pending", data }
    }
    // Grow charges at payment time, so the payment is already captured.
    return { status: "captured", data: { ...data, ...verified } }
  }

  async getPaymentStatus(input: GetPaymentStatusInput): Promise<GetPaymentStatusOutput> {
    const data = (input.data ?? {}) as GrowSessionData
    const verified = await this.verifyPaid(data)
    return { status: verified ? "captured" : "pending", data: verified ? { ...data, ...verified } : data }
  }

  async capturePayment(input: CapturePaymentInput): Promise<CapturePaymentOutput> {
    return { data: input.data }
  }

  async refundPayment(input: RefundPaymentInput): Promise<RefundPaymentOutput> {
    const data = (input.data ?? {}) as GrowSessionData
    if (!data.transaction_id || !data.transaction_token) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Grow refund: the payment has no Grow transaction")
    }
    await this.client.refundTransaction({
      transactionId: data.transaction_id,
      transactionToken: data.transaction_token,
      refundSum: new BigNumber(input.amount).numeric,
    })
    return { data: input.data }
  }

  async cancelPayment(input: CancelPaymentInput): Promise<CancelPaymentOutput> {
    // Nothing to cancel at Grow before payment: an unused payment link expires after 10 minutes.
    return { data: input.data }
  }

  async deletePayment(input: DeletePaymentInput): Promise<DeletePaymentOutput> {
    return { data: input.data }
  }

  async retrievePayment(input: RetrievePaymentInput): Promise<RetrievePaymentOutput> {
    return { data: input.data }
  }

  /**
   * Grow's server-to-server notification is not signed, so its contents are
   * never trusted: only the process id and token are read from it, and the
   * payment status and amount are fetched back from Grow's API.
   */
  async getWebhookActionAndData(
    payload: ProviderWebhookPayload["payload"]
  ): Promise<WebhookActionResult> {
    const fields = readWebhookFields(payload.data, payload.rawData)
    if (!fields.processId || !fields.processToken) {
      return { action: PaymentActions.NOT_SUPPORTED }
    }

    let info: GrowProcessInfo
    try {
      info = await this.client.getPaymentProcessInfo(fields.processId, fields.processToken)
    } catch (error) {
      this.logger.warn(`Grow webhook: could not verify process ${fields.processId}: ${(error as Error).message}`)
      return { action: PaymentActions.NOT_SUPPORTED }
    }

    const paid = findPaidTransaction(info)
    if (!paid || !fields.sessionId) {
      return { action: PaymentActions.PENDING }
    }

    try {
      await this.client.approveTransaction({ ...fields.raw, ...paid })
    } catch (error) {
      // Grow still completes the charge; log it and continue.
      this.logger.warn(`Grow approveTransaction failed for process ${fields.processId}: ${(error as Error).message}`)
    }

    // authorizePayment re-checks this process against the session's own stored
    // process id and amount before anything is captured.
    return {
      action: PaymentActions.SUCCESSFUL,
      data: { session_id: fields.sessionId, amount: new BigNumber(Number(paid.sum)) },
    }
  }

  private async createProcess(args: {
    sessionId?: string
    amount: number
    currencyCode: string
    payer?: { fullName: string; phone: string; email?: string }
    returnTo?: { cartId: string; countryCode: string }
  }): Promise<GrowSessionData> {
    this.assertConfigured()

    if (args.currencyCode.toLowerCase() !== "ils") {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Grow accepts payments in ILS only")
    }
    if (!args.payer) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Grow needs the payer's full name and an Israeli mobile number"
      )
    }

    const storefront = this.options.storefrontUrl!.replace(/\/$/, "")
    const backend = this.options.backendUrl!.replace(/\/$/, "")
    const country = args.returnTo?.countryCode ?? "il"
    const successUrl = args.returnTo
      ? `${storefront}/api/grow/return?cart_id=${args.returnTo.cartId}&country_code=${country}`
      : `${storefront}/${country}/checkout?step=review`
    const cancelUrl = `${storefront}/${country}/checkout?step=payment&error=payment_canceled`

    const process = await this.client.createPaymentProcess({
      sum: args.amount,
      description: cleanText(this.options.description ?? "הזמנה באתר"),
      successUrl,
      cancelUrl,
      notifyUrl: `${backend}/hooks/payment/grow_grow`,
      fullName: args.payer.fullName,
      phone: args.payer.phone,
      email: args.payer.email,
      customFields: args.sessionId ? { cField1: args.sessionId } : undefined,
    })

    return {
      session_id: args.sessionId,
      amount: args.amount,
      currency_code: args.currencyCode,
      process_id: String(process.processId),
      process_token: process.processToken,
      url: process.url,
      payer: { full_name: args.payer.fullName, phone: args.payer.phone, email: args.payer.email },
      return: args.returnTo ? { cart_id: args.returnTo.cartId, country_code: country } : undefined,
    }
  }

  /** Asks Grow whether this session's own process was paid in full. */
  private async verifyPaid(data: GrowSessionData): Promise<Partial<GrowSessionData> | undefined> {
    if (!data.process_id || !data.process_token) {
      return undefined
    }
    const info = await this.client.getPaymentProcessInfo(data.process_id, data.process_token)
    if (String(info.processId) !== String(data.process_id)) {
      return undefined
    }
    const paid = findPaidTransaction(info)
    if (!paid) {
      return undefined
    }
    if (!sumsMatch(Number(paid.sum), data.amount)) {
      this.logger.error(
        `Grow process ${data.process_id} was paid ${paid.sum} but the session expects ${data.amount}`
      )
      return undefined
    }
    return {
      transaction_id: String(paid.transactionId),
      transaction_token: paid.transactionToken,
      asmachta: paid.asmachta,
      card_suffix: paid.cardSuffix,
      card_brand: paid.cardBrand,
    }
  }

  private readPayer(
    data: Record<string, unknown>,
    input: { context?: InitiatePaymentInput["context"] }
  ): { fullName: string; phone: string; email?: string } | undefined {
    const payer = (data.payer ?? {}) as Record<string, unknown>
    const customer = input.context?.customer
    const fullName = cleanText(
      String(payer.full_name ?? [customer?.first_name, customer?.last_name].filter(Boolean).join(" "))
    )
    const phone = normalizeIsraeliMobile(String(payer.phone ?? customer?.phone ?? ""))
    const emailRaw = String(payer.email ?? customer?.email ?? "")
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw) ? emailRaw : undefined

    if (fullName.split(" ").filter(Boolean).length < 2 || !phone) {
      return undefined
    }
    return { fullName, phone, email }
  }

  private readReturn(data: Record<string, unknown>) {
    const cartId = data.cart_id
    const countryCode = data.country_code
    if (typeof cartId === "string" && CART_ID.test(cartId)) {
      return {
        cartId,
        countryCode: typeof countryCode === "string" && COUNTRY_CODE.test(countryCode) ? countryCode : "il",
      }
    }
    return undefined
  }

  private assertConfigured() {
    const missing = (["userId", "pageCode", "storefrontUrl", "backendUrl"] as const).filter(
      (key) => !this.options[key]
    )
    if (missing.length) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Grow payments are not configured: missing ${missing.join(", ")}`
      )
    }
  }
}

export default GrowPaymentProviderService

/// <reference types="jest" />
import { GrowClient } from "../client"
import GrowPaymentProviderService from "../service"
import { cleanText, normalizeIsraeliMobile, readWebhookFields, sumsMatch } from "../utils"

type Call = { method: string; fields: Record<string, string> }

/** A fake Grow API: records calls and answers from a per-method table. */
function fakeGrow(answers: Record<string, unknown>) {
  const calls: Call[] = []
  const fetchImpl = (async (url: string, init: { body: FormData }) => {
    const method = url.split("/").pop()!
    const fields: Record<string, string> = {}
    init.body.forEach((value, key) => {
      fields[key] = String(value)
    })
    calls.push({ method, fields })
    const data = answers[method]
    const body = data === undefined
      ? { status: 0, err: { id: 1, message: "error" }, data: "" }
      : { status: 1, err: "", data }
    return new Response(JSON.stringify(body), { status: 200 })
  }) as unknown as typeof fetch
  return { calls, fetchImpl }
}

const logger = { info: jest.fn(), warn: jest.fn(), error: jest.fn() } as any

const options = {
  userId: "user1",
  pageCode: "page1",
  apiUrl: "https://grow.test/api",
  storefrontUrl: "https://shop.example.com",
  backendUrl: "https://api.example.com",
}

function makeService(answers: Record<string, unknown>) {
  const grow = fakeGrow(answers)
  const service = new GrowPaymentProviderService({ logger }, options)
  ;(service as any).client = new GrowClient(
    { apiUrl: options.apiUrl, userId: options.userId, pageCode: options.pageCode },
    grow.fetchImpl
  )
  return { service, calls: grow.calls }
}

const created = { processId: "734754", processToken: "tok", url: "https://grow.test/pay/abc" }
const paidInfo = (sum: string) => ({
  processId: "734754",
  processToken: "tok",
  transactions: [
    { statusCode: "2", status: "שולם", sum, transactionId: "99", transactionToken: "ttok", asmachta: "123", cardSuffix: "4580" },
  ],
})

describe("Grow utils", () => {
  it("cleans text of special characters", () => {
    expect(cleanText("ישראל ישראלי!  <b>")).toBe("ישראל ישראלי b")
  })

  it("normalizes Israeli mobile numbers", () => {
    expect(normalizeIsraeliMobile("+972-50-123-4567")).toBe("0501234567")
    expect(normalizeIsraeliMobile("050 123 4567")).toBe("0501234567")
    expect(normalizeIsraeliMobile("03-1234567")).toBeUndefined()
  })

  it("compares sums to the agorah", () => {
    expect(sumsMatch(208, 208.001)).toBe(true)
    expect(sumsMatch(208, 207.99)).toBe(false)
    expect(sumsMatch(undefined, 1)).toBe(false)
  })

  it("reads webhook fields from nested, bracketed and raw bodies", () => {
    expect(readWebhookFields({ data: { processId: "1", processToken: "t", customFields: { cField1: "payses_A1" } } }))
      .toMatchObject({ processId: "1", processToken: "t", sessionId: "payses_A1" })
    expect(readWebhookFields({ "data[processId]": "2", "data[processToken]": "u", "data[customFields][cField1]": "payses_B2" }))
      .toMatchObject({ processId: "2", processToken: "u", sessionId: "payses_B2" })
    expect(readWebhookFields({}, Buffer.from("data%5BprocessId%5D=3&data%5BprocessToken%5D=v")))
      .toMatchObject({ processId: "3", processToken: "v" })
    expect(readWebhookFields({ data: { processId: "1", processToken: "t", customFields: { cField1: "not-a-session" } } }).sessionId)
      .toBeUndefined()
  })
})

describe("GrowPaymentProviderService", () => {
  const payer = { full_name: "ישראל ישראלי", phone: "050-1234567", email: "a@example.com" }

  it("creates a Grow process with the server amount and safe return URLs", async () => {
    const { service, calls } = makeService({ createPaymentProcess: created })
    const result = await service.initiatePayment({
      amount: 208,
      currency_code: "ils",
      data: { session_id: "payses_1", payer, cart_id: "cart_X1", country_code: "il", amount: 1 },
    })

    expect(result.id).toBe("734754")
    expect(result.data).toMatchObject({ amount: 208, url: created.url, process_token: "tok" })
    const sent = calls[0].fields
    expect(sent.sum).toBe("208.00")
    expect(sent.cField1).toBe("payses_1")
    expect(sent["pageField[phone]"]).toBe("0501234567")
    expect(sent.successUrl).toBe("https://shop.example.com/api/grow/return?cart_id=cart_X1&country_code=il")
    expect(sent.notifyUrl).toBe("https://api.example.com/hooks/payment/grow_grow")
  })

  it("ignores a cart id that could inject into the return URL", async () => {
    const { service, calls } = makeService({ createPaymentProcess: created })
    await service.initiatePayment({
      amount: 10,
      currency_code: "ils",
      data: { payer, cart_id: "cart_1&x=https://evil.example" },
    })
    expect(calls[0].fields.successUrl).toBe("https://shop.example.com/il/checkout?step=review")
  })

  it("refuses non-ILS amounts and missing payer details", async () => {
    const { service } = makeService({ createPaymentProcess: created })
    await expect(service.initiatePayment({ amount: 10, currency_code: "usd", data: { payer } })).rejects.toThrow("ILS")
    await expect(service.initiatePayment({ amount: 10, currency_code: "ils", data: {} })).rejects.toThrow("payer")
  })

  it("fails clearly when Grow credentials are missing", async () => {
    const service = new GrowPaymentProviderService({ logger }, { ...options, userId: undefined })
    await expect(service.initiatePayment({ amount: 10, currency_code: "ils", data: { payer } })).rejects.toThrow("userId")
  })

  const sessionData = { process_id: "734754", process_token: "tok", amount: 208, currency_code: "ils" }

  it("captures only when Grow reports the full amount paid", async () => {
    const paid = makeService({ getPaymentProcessInfo: paidInfo("208") })
    await expect(paid.service.authorizePayment({ data: sessionData })).resolves.toMatchObject({
      status: "captured",
      data: { transaction_id: "99", transaction_token: "ttok", asmachta: "123" },
    })

    const underpaid = makeService({ getPaymentProcessInfo: paidInfo("1") })
    await expect(underpaid.service.authorizePayment({ data: sessionData })).resolves.toMatchObject({ status: "pending" })

    const unpaid = makeService({ getPaymentProcessInfo: { processId: "734754", transactions: [] } })
    await expect(unpaid.service.authorizePayment({ data: sessionData })).resolves.toMatchObject({ status: "pending" })
  })

  it("verifies webhooks with Grow instead of trusting the payload", async () => {
    const { service, calls } = makeService({ getPaymentProcessInfo: paidInfo("208"), approveTransaction: {} })
    const result = await service.getWebhookActionAndData({
      data: { data: { processId: "734754", processToken: "tok", sum: "99999", statusCode: "2", customFields: { cField1: "payses_1" } } },
      rawData: "",
      headers: {},
    })

    expect(result).toMatchObject({ action: "captured", data: { session_id: "payses_1" } })
    expect(Number(result.data!.amount)).toBe(208)
    expect(calls.map((c) => c.method)).toEqual(["getPaymentProcessInfo", "approveTransaction"])
    expect(calls[1].fields.pageCode).toBe("page1")
  })

  it("does nothing for a webhook Grow does not confirm", async () => {
    const { service, calls } = makeService({})
    const result = await service.getWebhookActionAndData({
      data: { data: { processId: "1", processToken: "fake", statusCode: "2", customFields: { cField1: "payses_1" } } },
      rawData: "",
      headers: {},
    })
    expect(result.action).toBe("not_supported")
    expect(calls.map((c) => c.method)).toEqual(["getPaymentProcessInfo"])
  })

  it("refunds through Grow with the stored transaction", async () => {
    const { service, calls } = makeService({ refundTransaction: {} })
    await service.refundPayment({ amount: 89, data: { transaction_id: "99", transaction_token: "ttok" } })
    expect(calls[0]).toMatchObject({
      method: "refundTransaction",
      fields: { transactionId: "99", transactionToken: "ttok", refundSum: "89.00", userId: "user1" },
    })
  })

  it("opens a new process when the amount changes", async () => {
    const { service, calls } = makeService({ createPaymentProcess: created })
    const same = await service.updatePayment({ amount: 208, currency_code: "ils", data: { ...sessionData, payer: { full_name: "ישראל ישראלי", phone: "0501234567" } } })
    expect(calls).toHaveLength(0)
    expect(same.data).toMatchObject({ amount: 208 })

    const changed = await service.updatePayment({ amount: 250, currency_code: "ils", data: { ...sessionData, payer: { full_name: "ישראל ישראלי", phone: "0501234567" } } })
    expect(calls[0].fields.sum).toBe("250.00")
    expect(changed.data).toMatchObject({ amount: 250 })
  })
})

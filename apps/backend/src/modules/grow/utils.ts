/** Grow rejects "special characters" in text fields. Keep letters (any script), digits and spaces. */
export function cleanText(value: string): string {
  return value
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100)
}

/** Returns an Israeli mobile number as 05XXXXXXXX, or undefined if it isn't one. */
export function normalizeIsraeliMobile(value: string): string | undefined {
  let digits = value.replace(/\D/g, "")
  if (digits.startsWith("972")) {
    digits = `0${digits.slice(3)}`
  }
  return /^05\d{8}$/.test(digits) ? digits : undefined
}

/** Compares two amounts in major units, to the agorah. */
export function sumsMatch(a: number | undefined, b: number | undefined): boolean {
  if (a === undefined || b === undefined || Number.isNaN(a) || Number.isNaN(b)) {
    return false
  }
  return Math.abs(a - b) < 0.005
}

type WebhookFields = {
  processId?: string
  processToken?: string
  sessionId?: string
  /** The notification's `data` fields, as sent, for approveTransaction. */
  raw: Record<string, unknown>
}

/**
 * Grow posts its notification as form fields, sometimes nested as `data[...]`.
 * Accepts a parsed JSON body, a parsed form body, or the raw body.
 */
export function readWebhookFields(body: unknown, rawBody?: unknown): WebhookFields {
  let flat: Record<string, unknown> = {}

  if (body && typeof body === "object" && Object.keys(body).length) {
    flat = body as Record<string, unknown>
  } else if (rawBody) {
    const text = Buffer.isBuffer(rawBody) ? rawBody.toString("utf8") : String(rawBody)
    try {
      flat = JSON.parse(text)
    } catch {
      flat = Object.fromEntries(new URLSearchParams(text))
    }
  }

  const nested =
    flat.data && typeof flat.data === "object" ? (flat.data as Record<string, unknown>) : {}
  const pick = (key: string): string | undefined => {
    const value = nested[key] ?? flat[`data[${key}]`] ?? flat[key]
    return value === undefined || value === null || value === "" ? undefined : String(value)
  }
  const customFields =
    nested.customFields && typeof nested.customFields === "object"
      ? (nested.customFields as Record<string, unknown>)
      : {}
  const sessionRaw =
    customFields.cField1 ?? flat["data[customFields][cField1]"] ?? flat.cField1 ?? pick("cField1")

  const raw: Record<string, unknown> = { ...nested }
  for (const [key, value] of Object.entries(flat)) {
    const match = /^data\[([A-Za-z0-9]+)\]$/.exec(key)
    if (match) {
      raw[match[1]] = value
    }
  }

  const sessionId = typeof sessionRaw === "string" && /^payses_[A-Za-z0-9]+$/.test(sessionRaw) ? sessionRaw : undefined

  return {
    processId: pick("processId"),
    processToken: pick("processToken"),
    sessionId,
    raw,
  }
}

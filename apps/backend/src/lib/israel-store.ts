/**
 * Store settings for the Israeli launch market.
 *
 * These values are only used to seed a fresh database. After that, the source of
 * truth is the database, and merchants change them in the admin
 * (Settings → Tax Regions, Regions, Locations). Never read the VAT rate from
 * this file at runtime: prices and taxes are always calculated by the
 * commerce backend from the stored tax region (spec section 7.4).
 */
export const ISRAEL_STORE = {
  storeName: "Fashion Platform",
  currencyCode: "ils",
  countryCode: "il",
  regionName: "ישראל",
  /**
   * Israeli VAT, 18% since 1 January 2025. Verify against the Israel Tax
   * Authority before going to production.
   */
  vat: {
    name: "מע\"מ",
    code: "IL-VAT",
    rate: 18,
    effectiveFrom: "2025-01-01",
  },
  /** Israeli consumer prices are shown including VAT. */
  pricesIncludeTax: true,
  warehouse: {
    name: "מחסן מרכזי",
    city: "Tel Aviv",
  },
  shipping: {
    standard: { name: "משלוח רגיל", description: "3-5 ימי עסקים", code: "standard", amount: 30 },
    express: { name: "משלוח מהיר", description: "1-2 ימי עסקים", code: "express", amount: 50 },
    pickup: { name: "איסוף עצמי", description: "איסוף מהמחסן", code: "pickup", amount: 0 },
  },
} as const

# Roadmap status

מעקב אחר שלבי המימוש מסעיף 9 באפיון.

## Phase 1 — Foundation & Core Commerce

| פריט | מצב |
| --- | --- |
| Monorepo (pnpm + Turborepo) | בוצע |
| Next.js + Medusa | בוצע (Medusa 2.23, Next.js 16) |
| PostgreSQL (pgvector, pg_trgm) ו-Redis ב-Docker | בוצע |
| קטלוג, וריאנטים (מידה/צבע), מחירים בש"ח ומלאי | בוצע, עם נתוני דוגמה |
| מע"מ 18% כולל במחיר, כנתון ולא כקוד | בוצע |
| עגלה, Checkout והזמנות | בוצע, נבדק מקצה לקצה ב-`scripts/smoke-checkout.mjs` |
| משלוחים: רגיל, מהיר, איסוף עצמי | בוצע עם ספק ידני; חיבור לחברת שילוח ממתין להחלטה |
| ספק סליקה ישראלי | Grow: מחובר ונבדק מול שרת מדומה, ממתין לפרטי חשבון בדיקה מ-Grow (ראו [payments-grow.md](payments-grow.md)) |
| Admin Dashboard בסיסי | בוצע (ממשק הניהול של Medusa ב-`/app`) |
| CI | בוצע: Lint ובדיקות יחידה ל-Backend, מיגרציות, בדיקות רכישה (כולל Grow) ו-Build לחנות |
| Object Storage (S3) | טרם |
| Logging, Sentry, OpenTelemetry | טרם |

## Phase 2 — Storefront & Discovery

- תרגום כל ממשק החנות לעברית וליטוש RTL (כרגע: `lang="he" dir="rtl"` ומחירים ב-₪, אבל רוב הטקסטים עדיין באנגלית מתבנית Medusa).
- דף בית, קטגוריות נשים/גברים/נעליים/אקססוריז, פילטרים לפי מידה, צבע ומחיר.
- תיקון שגיאות ה-Lint שהגיעו מתבנית החנות (`pnpm --filter @dtc/storefront lint`), והוספתו ל-CI.
- מיתוג (שם, לוגו, צבעים, פונטים).

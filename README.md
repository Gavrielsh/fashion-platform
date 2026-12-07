# fashion-platform

פלטפורמת E-commerce לאופנה והנעלה לשוק הישראלי, עם חוויית קנייה מבוססת AI Agents.

- מסמך האפיון הטכני והמוצרי: [docs/spec.md](docs/spec.md)
- מצב הפיתוח לפי שלבי האפיון: [docs/roadmap.md](docs/roadmap.md)

An agentic fashion and footwear e-commerce platform for the Israeli market (Hebrew, RTL).
The full specification lives in [docs/spec.md](docs/spec.md).

## מבנה

| תיקייה | תוכן |
| --- | --- |
| `apps/backend` | Medusa 2 (מוצרים, וריאנטים, מלאי, מחירים, עגלה, הזמנות, ממשק ניהול ב-`/app`) |
| `apps/storefront` | Next.js App Router, החנות שהלקוח רואה |
| `infrastructure/docker` | הגדרות PostgreSQL (pgvector, pg_trgm) |
| `scripts/smoke-checkout.mjs` | בדיקת רכישה מקצה לקצה מול ה-API |
| `docs/` | אפיון ותיעוד |

## הרצה מקומית

דרוש: Node 22.23+, pnpm 10, Docker.

```bash
pnpm install
pnpm services:up                                   # PostgreSQL + Redis
cp apps/backend/.env.template apps/backend/.env
pnpm backend:migrate                               # מיגרציות + נתוני חנות ישראלית לדוגמה
cd apps/backend && pnpm exec medusa user -e admin@example.com -p <password> && cd ../..
pnpm backend:dev                                   # http://localhost:9000, ניהול: http://localhost:9000/app
```

ה-Seed יוצר מפתח Publishable. אפשר להעתיק אותו מממשק הניהול (Settings → Publishable API Keys), ואז:

```bash
cp apps/storefront/.env.template apps/storefront/.env.local   # ולמלא NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
pnpm storefront:dev                                            # http://localhost:8000
MEDUSA_PUBLISHABLE_KEY=pk_... pnpm smoke:checkout              # בדיקת רכישה מלאה
```

## עקרונות

- מחירים, מלאי, מע"מ ותשלום מחושבים רק ב-Backend. ה-AI לעולם לא קובע אותם (אפיון, סעיף 5).
- שיעור המע"מ (18%) נשמר כנתון ב-Tax Region ולא כקבוע בקוד. ערכי ה-Seed נמצאים ב-`apps/backend/src/lib/israel-store.ts`.
- הנחיות לעבודה בקוד: [AGENTS.md](AGENTS.md).

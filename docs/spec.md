# **מסמך אפיון טכני ומוצרי — פלטפורמת E-commerce Agentic לאופנה והנעלה**

**גרסה:** 1.0\
**תאריך:** 7 בדצמבר 2026\
**מטרת המסמך:** להגדיר כיצד נבנה את האתר בפועל — ארכיטקטורה, טכנולוגיות, מבנה הדפים, יכולות המערכת, חלוקת השירותים, אבטחה ושלבי מימוש.

המסמך מתייחס לאתר אופנה והנעלה שהוא חנות E-commerce מלאה, עם חוויית קנייה מבוססת AI Agents. ה-AI יהיה שכבת אינטראקציה וגילוי מוצרים מעל מערכת מסחר רגילה ואמינה — לא תחליף למנוע המחירים, המלאי, ההזמנות והתשלומים.

**עיקרון ארכיטקטוני מרכזי:** פעולות מסחריות קריטיות יבוצעו באמצעות APIs וכללים דטרמיניסטיים. Agents יוכלו להבין בקשות, להמליץ, לחפש, להרכיב הופעות ולהפעיל תהליכים מוגדרים; הם לא יקבעו בעצמם מחיר, זמינות, זכאות להנחה או הצלחת תשלום.

הנחות העבודה לצורך האפיון:

- האתר מיועד בראש ובראשונה לשוק הישראלי, בעברית וב-RTL, עם אפשרות להוסיף אנגלית ומטבעות נוספים.
- האתר ימכור בגדים, נעליים ואביזרי אופנה.
- האתר יכלול קטלוג, חיפוש, עמודי מוצר, עגלת קניות, Checkout, חשבונות משתמשים, הזמנות, החזרות וממשק ניהול.
- ה-AI יהיה חלק מרכזי בחוויית הקנייה, אך כל מסלול קנייה רגיל יישאר זמין גם ללא שימוש בו.
- נבנה מערכת שניתן להרחיב בהמשך למספר מותגים, ספקים, שווקים וערוצי מכירה.

## **1. מה בדיוק אנחנו בונים**

## **מבנה המערכת**

**Storefront — האתר שהלקוח רואה**

Homepage · Catalog · Search · Product Pages · Cart · Checkout · Account

**Agentic Experience Layer**

Shopping Agent · Search Agent · Styling Agent · Sizing Agent · Visual Discovery

**Commerce & Application Layer**

Catalog · Pricing · Inventory · Cart · Orders · Customers · Promotions

**Data & Infrastructure Layer**

PostgreSQL · pgvector · Object Storage · Queue · Cache · Observability

**External Providers**

Payment · Shipping · Email/SMS · AI Models · VTON · Analytics

המערכת תיבנה כשכבות נפרדות עם APIs ברורים. כך ניתן יהיה להחליף ספק AI, מערכת תשלומים או מנוע מסחר בלי לשכתב את כל האתר.

### **חוויית המשתמש המרכזית**

הלקוח יוכל לבצע שלוש פעולות מרכזיות:

1. **לקנות בדרך המסורתית:** ניווט בקטגוריות, סינון, בחירת מידה, הוספה לסל ותשלום.
2. **לקנות באמצעות שיחה:** לתאר מה הוא מחפש, לקבל מוצרים מתאימים, להשוות ביניהם ולבנות Outfit.
3. **לקנות באמצעות תמונה והתאמה אישית:** להעלות תמונת השראה או תמונה שלו, למצוא פריטים דומים, לקבל המלצות מידה ובהמשך להשתמש ב-Virtual Try-On.

## **2. בחירת הטכנולוגיות**

ההמלצה היא להתחיל ב-**Modular Monolith** ולא ב-Microservices מלאים. כלומר: מערכת Backend אחת שמחולקת למודולים עם גבולות ברורים, ולצידה שירותים נפרדים רק כשיש הצדקה תפעולית — למשל עיבוד תמונות או הרצת מודלי ML.

הגישה הזו מצמצמת מורכבות בתחילת הדרך, אבל משאירה אפשרות לפצל רכיבים בהמשך.

### **2.1 Stack מומלץ**

| שכבה                | טכנולוגיה                           | למה נשתמש בה                                                       |
| ------------------- | ----------------------------------- | ------------------------------------------------------------------ |
| Frontend            | Next.js App Router                  | אתר מהיר, SEO, SSR, Server Components וניתוב                       |
| שפת פיתוח ראשית     | TypeScript                          | שפה אחידה ל-Frontend, Backend, APIs ו-Agent orchestration          |
| UI                  | React + Tailwind CSS                | בניית ממשק מודולרי, רספונסיבי ומהיר לשינוי                         |
| UI Components       | shadcn/ui + Radix UI                | רכיבים נגישים ובסיס עיצוב שניתן להתאים למותג                       |
| Forms & Validation  | React Hook Form + Zod               | ולידציה עקבית בלקוח ובשרת                                          |
| Data Fetching       | TanStack Query, לפי הצורך           | ניהול בקשות ונתונים אינטראקטיביים בצד הלקוח                        |
| Commerce Backend    | Medusa.js                           | ניהול מוצרים, וריאנטים, עגלות, הזמנות, מלאי, מחירים ומבצעי מכירה   |
| Main Database       | PostgreSQL                          | מקור האמת לכל נתוני המסחר והמשתמשים                                |
| Vector Search       | pgvector                            | חיפוש סמנטי ודמיון תמונות בתוך PostgreSQL                          |
| Text Search         | PostgreSQL FTS + pg_trgm            | חיפוש טקסטואלי, התאמות חלקיות, שגיאות כתיב וחיפוש בעברית           |
| Cache               | Redis                               | Cache, Rate Limiting, תורים קלים ונתונים זמניים                    |
| Background Jobs     | BullMQ                              | עבודות אסינכרוניות: יצירת תמונות, Embeddings, הודעות ועדכוני קטלוג |
| Agent Orchestration | LangGraph.js, במקומות המתאימים      | ניהול תהליכים עם State, branching, checkpoints ו-Human-in-the-loop |
| LLM Integration     | Vercel AI SDK                       | Streaming, Tool Calling ו-Structured Output                        |
| AI UI Protocol      | AG-UI, אם נדרש                      | תקשורת מובנית בין Agent Backend לממשק משתמש                        |
| File Storage        | S3-compatible Object Storage        | תמונות מוצרים, תמונות משתמשים ותוצרי VTON                          |
| Authentication      | Auth.js או ספק Authentication מנוהל | התחברות, Sessions, OAuth והרשאות                                   |
| Payments            | ספק סליקה מתאים לישראל              | תשלום, אישור עסקאות, ביטולים והחזרים                               |
| Monitoring          | OpenTelemetry + Sentry              | מעקב אחר שגיאות, Traces וביצועים                                   |
| Product Analytics   | PostHog או כלי אנליטיקה מקביל       | Funnel, Conversion, חיפוש, שימוש ב-AI וניסויי A/B                  |
| Deployment          | Docker + CI/CD                      | סביבות פיתוח, בדיקות ופריסה מבוקרת                                 |

הבחירה ב-Next.js App Router מאפשרת להשתמש ב-Server Components כברירת מחדל ולהוסיף Client Components רק במקומות שדורשים אינטראקציה. כך נמנע משליחת JavaScript מיותר לדפדפן.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://nextjs.org\&sz=32)

Next.js+1



Medusa מספקת מודולים ייעודיים ל-Product, Inventory, Cart, Pricing, Promotion, Payment, Order ו-Fulfillment, ולכן היא מועמדת מתאימה למערכת שבה נרצה לשלוט בחוויית המסחר ובתהליכים מותאמים.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://docs.medusajs.com\&sz=32)

Medusa Documentation+1



### **2.2 החלטת Commerce: למה Medusa ולא Shopify?**

| קריטריון                       | Medusa                       | Shopify                                    |
| ------------------------------ | ---------------------------- | ------------------------------------------ |
| שליטה ב-Backend                | גבוהה                        | מוגבלת לממשקים וליכולות הפלטפורמה          |
| התאמה לתהליכי Agentic ייחודיים | גבוהה                        | אפשרית, אך תלויה ב-APIs ובמגבלות הפלטפורמה |
| ניהול תפעולי                   | באחריותנו במידה רבה          | רוב התשתית מנוהלת                          |
| התאמות לוגיקה                  | גמישות גבוהה                 | הרחבות ו-Apps בהתאם למגבלות                |
| Time to Market                 | בינוני                       | מהיר יחסית                                 |
| תחזוקה                         | נדרשת אחריות הנדסית ותפעולית | פחות אחריות על ליבת המסחר                  |
| התאמה למערכת מותאמת אישית      | גבוהה                        | טובה, אך עם גבולות פלטפורמה                |

**החלטה מומלצת: Medusa**, בתנאי שיש צוות שמסוגל לתחזק Backend, Database, Deployments, Security ו-Integrations.

אם המטרה העסקית היא להשיק חנות מהר ככל האפשר עם מינימום אחריות תשתיתית, Shopify Headless היא חלופה רצינית. Shopify מפרידה בין ה-Storefront לבין ה-Commerce Backend ומספקת APIs למוצרים, Collections, Cart, Pricing ו-Checkout.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://shopify.dev\&sz=32)

shopify.dev+1



ההחלטה הסופית צריכה להתקבל לאחר Proof of Concept קצר שיבדוק את שלושת התהליכים הקריטיים: ניהול Variants ומלאי, Checkout מקומי, והיכולת להוסיף פעולות Agentic בצורה בטוחה.

### **2.3 למה לא להקים PostgreSQL, Elasticsearch ו-Qdrant מהיום הראשון?**

נשתמש תחילה ב-PostgreSQL אחד:

- `tsvector` לחיפוש טקסטואלי.
- `pg_trgm` להתאמות חלקיות ולשגיאות כתיב.
- `pgvector` לחיפוש סמנטי ודמיון וקטורי.
- SQL רגיל לסינון לפי מחיר, מידה, צבע, מותג, מלאי וקטגוריה.

מנוע חיפוש נפרד יתווסף רק אם מדידות עומס ואיכות יצביעו על צורך. אין סיבה לתחזק שלוש מערכות אינדוקס לפני שהוכחנו שהמערכת הקיימת אינה מספקת את הביצועים הנדרשים.

**מדדי ההחלטה להוספת מנוע חיפוש נפרד:**

- Search P95 Latency.
- Recall\@K ו-NDCG של תוצאות החיפוש.
- זמן עדכון אינדקס לאחר שינוי מוצר או מלאי.
- עומס CPU/RAM וגודל האינדקס.
- עלות תפעולית כוללת.

### **2.4 חלוקת שפות: TypeScript ו-Python**

**TypeScript תהיה שפת הפיתוח הראשית.** לא נפתח שני Backends מקבילים בלי סיבה.

Python ייכנס רק לשירותים שבהם יש יתרון אקוסיסטמי או ביצועי ברור:

- Image Processing.
- Model Inference.
- Embedding Pipelines.
- ניסויים ואימון מודלים.
- שירותי VTON, אם נחליט להריץ מודל בעצמנו.

כל שירות Python יחשוף API מוגדר, ויתקשר עם המערכת באמצעות HTTP או Queue. מודולי המסחר, ה-Agents וה-Frontend יישארו ב-TypeScript.

## **3. מבנה האתר — כל הדפים והמסכים**

האתר יכיל Storefront, אזור משתמשים, אזור Agentic Shopping וממשק ניהול.

### **3.1 מבנה ניווט ראשי**

**Brand Logo**

נשים

גברים

נעליים

אקססוריז

New Arrivals

Sale

AI Stylist

# **Find your next look.**

Discover products, build outfits and find your fit.

Describe what you're looking for...

Search by text · Upload inspiration · Ask the AI Stylist

המחשה מבנית בלבד — לא עיצוב סופי.

### **3.2 רשימת דפים מלאה**

| נתיב                       | שם הדף             | מה יוצג בו                                                       |
| -------------------------- | ------------------ | ---------------------------------------------------------------- |
| `/`                        | Homepage           | Hero, קטגוריות, מוצרים מומלצים, New Arrivals וכניסה ל-AI Stylist |
| `/collections`             | כל הקולקציות       | קטגוריות וקולקציות                                               |
| `/collections/[slug]`      | Collection Page    | Grid מוצרים, Filters, Sorting ו-Breadcrumbs                      |
| `/products/[slug]`         | Product Page       | גלריית תמונות, מחיר, צבע, מידה, מלאי, תיאור והמלצות              |
| `/search`                  | Search Results     | תוצאות חיפוש רגיל וסמנטי                                         |
| `/discover`                | Visual Discovery   | חיפוש לפי תמונה והשראה                                           |
| `/stylist`                 | AI Stylist         | ממשק שיחה לבניית Outfit והמלצות                                  |
| `/outfits/[id]`            | Outfit Page        | הופעה שנבנתה, פריטים, החלפות ושמירה                              |
| `/fit-profile`             | Fit Profile        | פרופיל מידות והעדפות התאמה                                       |
| `/cart`                    | Cart               | פריטים, וריאנטים, כמויות, קופונים וסיכום                         |
| `/checkout`                | Checkout           | פרטי משלוח, תשלום וסיכום הזמנה                                   |
| `/order-confirmation/[id]` | Order Confirmation | אישור רכישה ופרטי הזמנה                                          |
| `/account`                 | Account            | פרטי משתמש, כתובות והעדפות                                       |
| `/account/orders`          | Orders             | היסטוריית הזמנות                                                 |
| `/account/orders/[id]`     | Order Details      | פרטי הזמנה, מעקב ומשלוח                                          |
| `/account/wishlist`        | Wishlist           | מוצרים שמורים                                                    |
| `/account/returns`         | Returns            | בקשות החזרה והחלפה                                               |
| `/about`                   | About              | מידע על המותג                                                    |
| `/contact`                 | Contact            | יצירת קשר                                                        |
| `/faq`                     | FAQ                | שאלות נפוצות                                                     |
| `/shipping-returns`        | Shipping & Returns | מדיניות משלוחים והחזרות                                          |
| `/privacy`                 | Privacy Policy     | מדיניות פרטיות                                                   |
| `/terms`                   | Terms              | תנאי שימוש                                                       |

בנוסף, נקים `/admin` לממשק הניהול. הוא לא יהיה חלק מהניווט הציבורי.

### **3.3 Homepage — דף הבית**

[AI Website Design Generator for Fast Site Concepts | BudgetPixel AI](https://images.openai.com/static-rsc-4/1OwJF5wkt4oZUcan8SGNl0ot0wFjjxAVyZSaZpjgRj_OB3yhoWL7qpCXGQdsJ0D_z2OOi2Jpw4x9airFS1r87OcJaiv6qXzzWfh9mjJyRhWUVcWyiDuF5xxK8AHOiX1ytgfKP7XfAmsyTUiBcCHZnVP2PI2DSAvdMdg_DHZW0xw?purpose=inline)

[Maison Website by Adeyi Olamide on Dribbble](https://images.openai.com/static-rsc-4/EFYJPaSYpS9OdXXm5gEcR4B9WmhZQYXX7foyK9DgoJgLQw98iweLKlio3FVfgpCvXU-27NlOwqNV9dCnY-CpluJd4dS6fSiw_sz7l9qVA3yCOwM6Vc7lGl4V0hBZoCtnCsIV1k2pL8wH76Oi870JZ80JrbO0xOuwUk3uXU5B4-g?purpose=inline)

[Olivienne: Fashion Ecommerce Website :: Behance](https://images.openai.com/static-rsc-4/hqaD-qBsjqEui1qjuLwej6J4k1otiorNEkQRrmjBd3B6wu5UWqlSR1Wn1tKXCBVeFOlNTRuzdxnvFDhm5ZtfIj0FLLnGCeecKnWq7nyIAjDrSqfDM9qJPQZXTFegEZtSg6cy3C0cYaiJtxGB5xGxNNHZ8J0Ojx70soPEh-JgAfE?purpose=inline)

16

הדף יכלול:

1. Hero Section עם תמונת קמפיין, כותרת ו-CTA.
2. Search Bar מרכזי עם אפשרות לתאר מוצר בשפה טבעית.
3. קיצורי דרך ל-AI Stylist ולחיפוש לפי תמונה.
4. קטגוריות ראשיות.
5. New Arrivals.
6. Trending Products.
7. Complete the Look — הצעות Outfit.
8. Personal Recommendations למשתמשים מחוברים.
9. אזור מותגי/Editorial.
10. Newsletter ו-Footer.

ה-Homepage יציג תוכן שונה לפי מצב המשתמש:

- אורח: קולקציות, טרנדים ומוצרים פופולריים.
- משתמש חוזר: המלצות המבוססות על העדפות והיסטוריית אינטראקציות, בכפוף להסכמות הפרטיות.
- משתמש שמגיע מקמפיין: תוכן שמותאם ל-Landing Page ולקמפיין.

### **3.4 Collection Page — קטגוריה**

[Modern e-commerce site by Halyna Yavurek on Dribbble](https://images.openai.com/static-rsc-4/nb__I4hCbWoS222QZZAHTD4UJeixIw3fFn_JF8tiX2EM1zuGVfFIvYf8Ifb1Aqy-T8RJiRO-ms3-3I06hsdU8PSFEk6GeLjXWleG7eFYBbtYjv1g6ISMsPQ7kqSdTFJfs16t20IEB0xPBftbdzxyBRyLst_YxW1klmsmRcBssII?purpose=inline)

[LuxeMira E-Commerce Fashion Shop Page & Sidebar Navigation by Mehbubur Rahman for kinetic Glyph on Dribbble](https://images.openai.com/static-rsc-4/ndL2h-kdVpK9MDRqxuFxMatoJ3rKqpoa74WbRaIPFBaaPOrJNnORgCVph35zrUn87QfAAsK8GpC_XfAU1nJYcxb2hPwaVKwLmXwCGbOQoXXxbv6-O3G2kPC0EU9aE5j4chxtPq1_AKgitXCPK-7sft9iNOGtyI17VnsbuJZ0PqA?purpose=inline)

[Local Shopping Ecommerce App by Samat Odedara on Dribbble](https://images.openai.com/static-rsc-4/JVakL3vNlfc7m0LO1F3Akk1UD3TsDEE-6-z-5kCyo7Ha4ZAz9TFPZngdPPdZGo6x2sBJXpDFv9fE6v3ElMjgwjB0Enf1nZiX5h9gPVdHwD_HUCqWr8dJDCYNUaGDmaTZj_H_FZABK-y8oXrybO9xUq3YYiQet-_t2zm20pE7AJE?purpose=inline)

[Fashion Clothing Ecommerce Website Design by Webyansh - Webflow Design & Development on Dribbble](https://images.openai.com/static-rsc-4/M8LyDvSPoZaUOrYGOvR_VOiYXtKViCUUB95MghvYaazh_owXi3g2UuQQ3uiUmDV3eM4Tume__E_Mw3v5NpxTJyj91bU7lsZj2JHmDtJ-al4KkHj1WCqz2miXu6406qwyfjsdMKkrui7VrodvTubZiCJYAeE2ORDMDUZ-I0mgTHk?purpose=inline)

[eCommerce UX – Design Strategies and Principles | Toptal®](https://images.openai.com/static-rsc-4/FkRQQ47BDP2bQr3dXVbC3I418sn6pZhhaJ5uPu_Iy8sm5yecWWjUFX9UjEB1MSkj-zxYr0dfmztTprevs25CKwVFnUF0rHo8MF6d-3_qBnv_U3x8rKQsEdbPUacNHXgIE_WVoB7WmCTdlHdqmzOqFpJc8lVZYXXpu0sL1x7XY7I?purpose=inline)

[Fashion E-commerce - Product Catalog Page by Naufal Hafiizh® for Pixelz on Dribbble](https://images.openai.com/static-rsc-4/PpvmFKzFX66hGlfRlN25DvLkdrGPkTALYzuXOPQXCCcLk7xiHSNK4vYiDr4Zgd-3Jup-k8B11ELinAZ3bZwaHrpi5Letv017eLRvRRhVXCOK7ZakEiNsGduLsd1n-zqEUHNN_oNu83BAPKSP6UYuH0uf-blrN50rEXiia7fGazs?purpose=inline)

[UI/UX Design Web App Resale & Rent Clothes  E-commerce Platform by Anna  (asol_design) on Dribbble](https://images.openai.com/static-rsc-4/-KhoxAc8CFcwZGzpo1dSE5PupwRJSd41WrACUGSlD7MHiZ90Zie3jUh6iLquQNJ3Ie4LtqsAWdKhdsOJRoOLdkkHn289gJk6iO4lHs3zveeeh5q6quzLVg1hv5l6oVN8QvxsDIXHRA05d7yyEvGCiOp8tBrLTDeH59pF6jw9poo?purpose=inline)

[Ecommerce Shop Page Design - Product Grid UI/UX & Web Design by Syed Mohammad Easin on Dribbble](https://images.openai.com/static-rsc-4/6nMOUofkahYBoeOx34jhvtXgSVXFTupz59FyrBaaqLjwwHGlwvmReKd3DkMzYOsjval-ZI6yw-8sa47Ascjl-uzLxi_fIXPOQVHqGQ1_C9uqEndNthva2r89K1QDqNH2ewjSGhaIiDzpszwGXQIIqVKgAhsNJlRa6-hyDmUgNiU?purpose=inline)

[Fashion Mobile App UI Design :: Behance](https://images.openai.com/static-rsc-4/Q2my0PAoWPuWzqzT_xBSPIPHQOJ8zAzArB7mLslXf1TviK4s6XPpTcVNnwRo1idyNPECqpAg4iBCkGqgGVs0ah-uWqnGfQ_9erKzHvO1outc7ez5LY_dG-736Y7H0bWJ11vX3zNtZUBfY3o88TJTby6mSTL0e0A7Z6Eucq8lCxY?purpose=inline)

[E-commerce | Online clothing store by Ilya Kolesnikov 👐💎 on Dribbble](https://images.openai.com/static-rsc-4/mZmsU7ZIW1XP7qoXv3OhkKEkMB-ycovIBrTDnSw0irmBryTx_avqxj8qDEkGIjfGzeLRuMOU6x6-XsTzm99XqcVx5bf3YlePm5RCxi9N_tAX6jgR5VHcfSR5AgTh2bQ1MvdchG3281M1tZURj-gwCUX6fGTrvSWrpc1m2Zo9cec?purpose=inline)

[絞り込み機能【徹底図解】UIデザインチェックリスト No.4 ｜fumufumuUI](https://images.openai.com/static-rsc-4/TX1vnx7SNE2FL2xtD0Fu2l6r2gtQXIKvibfdau8G5kq1FXTgoAe2HRp0-ZFy_RwshZ6lfityiW5brfEOym3JAhhb7DEIvqHwtVPaIPQXDTH75fTylV-1M5aL8nDlVe1UtIu-d0ri2nANMdwY3y25v3EHLAO0OfXHmRqjWutPjQI?purpose=inline)

[Chloe - Fast Fashion & Apparels Best WooCommerce Theme](https://images.openai.com/static-rsc-4/aeyrnGWzuCQ1UPT5TG9ySqy5lrEGKD5ZD977qXfpBeqlLnVtmhIbiyi4QvfxXlqG5-08bArhkU7-eT0nMocA1_Fp84M_WLd3hxk2ysnZNZlf29gLf8BSTov7oeexFdk2dF6o4xEjU5v6rnrTfmk6J6RfeonutyHZehkI7BWWLjI?purpose=inline)

יכולות:

- Filters לפי מידה, צבע, מותג, מחיר, חומר, סוג פריט וזמינות.
- Sorting לפי פופולריות, מחיר, חדשנות ורלוונטיות.
- Product Cards עם תמונה, מחיר, צבעים וזמינות.
- Quick Add, אם ניתן לבחור Variant באופן חד-משמעי.
- כפתור Ask AI על תוצאות החיפוש.
- Pagination או Infinite Scroll לפי בדיקות ביצועים ו-SEO.

### **3.5 Product Page — עמוד מוצר**

[Product Detail Page designs, themes, templates and downloadable graphic elements on Dribbble](https://images.openai.com/static-rsc-4/1M0MNTEtjSPth9qBdF-FGqGMh6zEnp4Dm42VQRcJuqogpSUZ1MQ3Qr_IWmVKpGVyGXTgynam5j414c2H9Rq3nOS_mTzIKX3ez9XB_BYQ9wNjeAlyO26EgwgCnQqKrc-jjNP6gYGEECvvUP4OE5Rv6D9z04PEChVmVJiMQMcNGYs?purpose=inline)

[12 eCommerce Product Page Design Examples (Scored Using a Conversion Framework)](https://images.openai.com/static-rsc-4/f0D82g81fr1Jtt-wndND9_BWqLQXmEUXO32ZYuAbbeQJ5Vp9KICBZEnBcFkHqgOK4IWO5az5G147rzdgDQk-VIQu7cHpa1bu7CLX4U6AhtJVQeGkLuAaz5JSwP0WWji-f5z2D79ltNXdhCcGTHtIiqE4DWKcXKWliZwk2lyhWt4?purpose=inline)

[160-Point Ecommerce Checklist – Plerdy](https://images.openai.com/static-rsc-4/iGoAnOF2-AaCIECov2ZVuI3W7xlAd6z4KQHj9OLwxlJpfVyVF-1H5d5e2rNR5xJ2nWqxl78RquXDXgDrTIxlmu86Oxsg5Nrckvo0GBwmSaQOUc2xXI6ABt4icVLSY9XPkoyu3z4MAR0SLwV5m1kSn3lvQAhg1i_lAnyhEVIiz6g?purpose=inline)

[Design website clothing store :: Behance](https://images.openai.com/static-rsc-4/X_ZitWdr4P3opkgrzbM8ochywO-sHuz5G2KFUyEiXMN5CP4IGAhpR0ZOuSxcC4VnAyoJ36QeM5v1ne09j2PyKYhJzi0ADRu0tgiWafkss6JTv3Fa4H8BcHaCGejrsD4k9pu_yQQQgiopLK5XXpyxbaMi4TDeZTX_Wbw7xUng8ak?purpose=inline)

[CUYANA | e-commerce redesign :: Behance](https://images.openai.com/static-rsc-4/qs44sx-88GOqhLh49DVgPzspERxOtvu7Fs9R2p08L3cPBRKO5aJmPRFE81oLRMVpnX8FPD6XC4GT25ZI8a0n2XJ5YlIZ45RwEw8gEjti6WsWyr-500qn11CQH2S__IZ-8wF1_zqhh29U8d74-duOPboAsM0-LLG8XtHc_7eKUHM?purpose=inline)

[Acne Studios — Online store :: Behance](https://images.openai.com/static-rsc-4/7BlTy-h5OLoO2ubapZd4xR0_tUkx5QA_A8xhY8DNegtCv7Df9DDEIEWRC7Y44C6Pf91VmRGnKu74uc5xDToG6bEaDpUiMuOGNwu3izQ5HIoHjCwA3PEdYsvGxmJddk5T9JrO4lJoulfWfpsOjajCUOWrDySfLf-LBu2TRVxZ1kE?purpose=inline)

[How can I add the Size Guide collapsible row only to some products? on Stiletto Theme](https://images.openai.com/static-rsc-4/R46TrxRIZU-v3xZHU63aEkmTQKvBKP50brFQ5iwjnRckmtEnHOnuMZUOipC276gAu7VEYxVWB19OpIyi8q6unlimrMeGCTl2fzlAw_lWWvKz27nP7_qU9xUQ0S0Tvup7-qBWlcFDOVP-4A9vmLqMhvdpoxMrOciYUXHpKtmLyXc?purpose=inline)

[7 Tips for Designing a Sale-Generating Product Page (+Examples) - Insight Blog - AgilityPortal](https://images.openai.com/static-rsc-4/3M3ZLHTl_tmPoINd-RzrK4vdHLYc1C7KDvuHaYGj55vUm9KfKxHC9IejOzt8PLBSLykESmavqrbvuCxyWU47R779I0lay_VrNIPbGlpnOafenVhcLZ6qZrF3RISZpH0mqBnT6mq_nvrzgsqpQqcPDC9agEJshYGuCF7UguxxJAk?purpose=inline)

[R A Y J E R E M I A - Product | UX | UI | Digital Designer](https://images.openai.com/static-rsc-4/KHDJw4HoT_01d0jRvw6PIrlGhLsAMB61Pe3rzc3DiCHK4Nzzb-ASrYkIm6Dxnf2zsWueH1P3EYqD-Y6fnDXMfwmEYUHl-8tNuhA3Pmn75Vq3SDK8B-f0U12eAeMNWSjtnufzdfSJXzGrjcOuz_Jaee0WzVFIDGeWV8GS-_npcTk?purpose=inline)

[How Shop the Look Tech Is Changing Retail | FindMine Blog](https://images.openai.com/static-rsc-4/fu5-HRi80MKt81m81v7b8jE_f5fZQz0CosjFur_VNE3B11IXQJovSX3pdzrK_Az9ciHQbq2q6-wkQzfWInZo0QE74P45RvtnnlhAUu7V3Ewvk8eZwxpXXbwmlabSQAv0hplpzlNazhwGi442Dq6Uycpk-58W0gh6ZEWhW4Kvqqw?purpose=inline)

[UX/UI E-com Online Store Website for Form :: Behance](https://images.openai.com/static-rsc-4/GD_-f2jo40gVrMkneHWx5u8rvTiYZjJj0-Qrh8GQYFEyfxMFR9Swn8gdH7oUsVH7tzTHkRd13aS6a8Gy9nu4INAwgj7LEphzPywP8NbVYT0o00RyEZqRweo5y3-hg_6X5G1a7OjF_qnuYkEWWOroG7T7S0-sdlmwW0H-eF16KhI?purpose=inline)

[Personalized Size Recommendations | Teva® UK](https://images.openai.com/static-rsc-4/dimzn0HpY3Od97_OzjsvXxZ-DjrK_-15G5hHLb3QfwUGUXk9RddoPkj4BBQLeJVQyvBWjLkRv-ChXodTqNxuFtRJcYoPHQptAkKcrEo3LQ6xQuj0KI6DghriCWT-prr6gS7W_D5oXfvypZXfqLuCNG0i7QCJqxP4-6AI6aQ2R9E?purpose=inline)

[Toteme | Store | Design concept :: Behance](https://images.openai.com/static-rsc-4/3d8VOXXmr0hNvVsyIHYXj7LIf5-aZsfDu-zjaH_3BeYGX0WywXRHmMvfagJbNrgSPqaXV1Icl1wZOICdyyGevIvgX3rFc-2wDHC0LG6Yvx8rGXccLna_IaS8E2Hl_PMbRCUmthw-nRRo5MimJrnvEtUFhXr3FAHsSjYLhzMV9Yw?purpose=inline)

[BERLIN Design Awards 2023](https://images.openai.com/static-rsc-4/kr0Ds9xRkWB6xNIus-Ec3PlwCGraAJOYjwEuLqHUuj8mFqNKQSHHfPZworE3uX37O2zUQWFOxvkI_PnvyRt_TaQ9F3vSBdeGlwoAEAjmXqBq-ow2tMWrpKVfe80lznRijXIxeS1c99jpIc5j1NV92gaH7k66zqWZgoAexF3Y2As?purpose=inline)

זהו אחד הדפים החשובים ביותר באתר.

**מבנה הדף:**

- Product Gallery.
- שם מוצר, מותג ומחיר.
- בחירת צבע.
- בחירת מידה.
- הצגת זמינות לפי Variant.
- Size Guide.
- תיאור, הרכב בד והוראות כביסה.
- משלוחים והחזרות.
- Add to Cart.
- Wishlist.
- Complete the Look.
- Similar Products.
- AI Product Assistant.

**יכולות AI בעמוד מוצר:**

- "איזו מידה כדאי לי להזמין?"
- "עם מה אפשר לשלב את הפריט?"
- "תמצא לי משהו דומה במחיר נמוך יותר."
- "האם הפריט מתאים לאירוע עסקי?"
- "הצג לי את הפריט על תמונה שלי" — רק לאחר הטמעת VTON.

ה-Agent יקבל נתוני מוצר ומלאי מה-Backend, ולא ימציא מאפיינים שאינם קיימים בקטלוג.

### **3.6 AI Stylist — ממשק הקנייה השיחתי**

[How AI Shopping Assistants Improve Outfit Discovery in Fashion](https://images.openai.com/static-rsc-4/VIF_0XXtED0xlo8IheanDzawzK_FlmJxNLFJgLZCk95OziZku2s7t9oHWFxDIvvw4KUrv1CXyBt2_SExXi5P7Qting70I1SQGEi9LZWKF5Iku9pheJc8ycgQYCPWgIldgxy-uQKXDBKeUmkxggcmjpX5orkzL7mhKhC1hJ-iFcc?purpose=inline)

[Zalando: Inspiring and empowering customers with AI-powered experiences | Zalando Corporate](https://images.openai.com/static-rsc-4/zUUTHCvpRYtJiPH95DuHcgjx_-2C6SUgINwIrt1bXkiqfVVb6dH9EMwUCAsOp6EpKlTzsgTUFCcJ9XFT1n3hD0ER16fGHQbBf4DZMdNgluzUHvyus2F4DkqbKM-EWPMTrFh3mwleZybfbn2vMU4aE5Fvgey25vdXaSLqctNtu2I?purpose=inline)

[INSPORA® - the virtual shopping assistant](https://images.openai.com/static-rsc-4/7NhfgVa8oWyqDe64w79anRyWjMNYbcJbpWWE36M91n4jm7yNu2oCaDTlwdCrWh9-Lu9SmU_oQyuD2yNv_z05li7Yp-WJxbNyOqTSFKrzbGZxt1rkvSn9SMSDxV2vSXbG6C6t1XjXscyYDXDpxZwZiyUmKONafYKV5DihONAE3lU?purpose=inline)

[AI in Fashion: 10 Best Ecommerce Tools for 2026](https://images.openai.com/static-rsc-4/wbGVIylb20Uiee_gGysfBQo-RE3TWXWcUy5LxsuzUec3_GO6HZLX_I0hACxfo-vSKJM_C7QmCFbe2KA1YCcM9AQ6zT7Ee09g0zM6uw3cioYIYj-SYqjAqinqePxF2gi4U2arRyqIg2DrsFxtlmDd7_hmh1OhhE8Sn368ean-rgE?purpose=inline)

[🤖Fashion AI assistant (Case Study) by Khushi on Dribbble](https://images.openai.com/static-rsc-4/71rE__Bg-mhbXhirdrQy5EAMEtBNHXCLx6F8ao2TKKZssaL-UXbhpQpdGSjQbu9j4cauC2Ia6q9YsRHH9gyKrLHRXLTKL_TNY2vTIH-GyfkivxnciEpdJMITxlPWpe531nk9Mj57OWgGAo70AocUnq2GDh2GW4pdra1Dot1atNg?purpose=inline)

[Ecommerce Solutions Platform for Global Brands | Swap](https://images.openai.com/static-rsc-4/Z6EQsaSnisGvGSmPSQW7rycdqgTkOSh6eijppOJk7CFjktj8ab-ohoNypZArvAA6_FpnlO9U9us44fxOmQDFy-9g9bVDO71qePeTf9Bfu5Yp7IhfmJqGK-conxWwbTnB1LLc3GC0Bn4FWyIvpucxjdrocS7kpGsAdRjiVaPjw4U?purpose=inline)

[Qlo Conversational User Interface](https://images.openai.com/static-rsc-4/ZoZYjUdmy5tRMqDk6V-ErS9dVxbJG0MqOdgSH_NqnG--PTjSTTn_0yhjvq3cqOsOKWzvxQ1I3bATZ0rdK_JHP7_uPfeIW2w4-VZIcjiKvDvHRwS-9RRAxKsEW-ATCkUD3I0VGGJXRTaESakIvBGmuuU3KE3w8YT6j0SDdUxRnMI?purpose=inline)

[Qlode - About us](https://images.openai.com/static-rsc-4/Rc72P2h2XEkpryuG_9aztI8ZkmIkQzx6_36XYv5TsBqzLW6zF4rQApuMovXjufV4pLzpAlQajbul9G7UvOuQoHF-CrP2uVYuLvFYTFwdKM8JHyBiudMacVXPZBTUCFA4TQ8MsmRSEzUsdgP_6yEFYHRKT9BYocZf5RL8j2v9QFg?purpose=inline)

[How AJIO Used Fynd AI agent automation to transform product discovery for millions of shoppers](https://images.openai.com/static-rsc-4/C9pxB8kmEtwTryGo2GKv3EE8mds9qn_MTTmYYg4eVKMELYoI4_U1kLK7B0wTFO9gOk0Isdm4f1DLupFplxYigC9pMPxkuIfZiTEWuMCreTBiGvylngiLQ771NOO9f7TcM6mU6YB4bjUw06Mue2KF0cTqQJpzR_QfqASGPf9MJbc?purpose=inline)

[Runa AI Stylist - Give every shopper an AI Stylist and matching looks | Shopify App Store](https://images.openai.com/static-rsc-4/aIvbbcvVAkp5W_X6s4FFzurEgmiP3VxM5a8YWip19SS2a8jsV1t3je9BNn_SnzQDFYBTon3hyUTYeCb_p5UJY8hG6db0VaT7_C4UFoOE8mW6ErejlWXidZjX2Cp1P0ZvZ_OAiW7yVzOd7pYf36Huh_lwWH_O15NJsWVIGSHVJwg?purpose=inline)

[Mango Stylist, o com comprar de forma online amb un assistent personal d'IA](https://images.openai.com/static-rsc-4/c6QATtLFKFKT0bLOrMVyFuoQp8Dsd6_7Q0GUT2dlXlpqH5ohpom_w6UHQmAAWhfnsBpnJGqvDi4be0L3-yxIM96JnRvnyBZxTxG8xc2MdaC69d3weLjGkby7VGQYSc3peuJCqkpvlDQjbaveK6UWwCJEZ7F-3qzfAy7iMv-v8g4?purpose=inline)

[AI Clothing Combinations & Outfits — Dresses and Looks for Every Occasion | DressMe](https://images.openai.com/static-rsc-4/LHJyQJRTyb0_fq7gDsvM1A_oUwOY6Tc_akbKwR1w4RaN2q595_UWyfIMyhQd3HZt84ct3pPtzVGUm6CqLRjEyxxu9bWU6J3DjY1Ujg-qsvTOuuRD-Kxj8V_GqEImnHm9WDKt6WQQ4c7NUfFSRlTu3p7PxdVvbDb6zdaUwJujTMM?purpose=inline)

[Luna: AI-Powered Wardrobe & Outfit Planner | Devpost](https://images.openai.com/static-rsc-4/ObOYx4-xGWKNnet075vI5Spt6XYMQanuoxg70khcgsxrtgYNrNtcL-20KIReWK7qcCLtW3yx7ml_E1CftUkTwoLOAKJZcTpxeqLvelZzDm2uAuUrvy4dfi_midYsiSYtYF6Et1pIo2g3MSplKQcmMSRbxDGvtDffyl2Vw2DYnFY?purpose=inline)

המשתמש יוכל לכתוב למשל:

> אני מחפש Outfit לחתונה בקיץ, בתקציב של 800 ש״ח, בסגנון אלגנטי אבל לא רשמי מדי.

המערכת תוכל:

1. לזהות סוג אירוע, עונה, סגנון ותקציב.
2. לשאול שאלות הבהרה רק כשחסר מידע מהותי.
3. לחפש פריטים במלאי.
4. להציע Outfit מלא.
5. להציג כל פריט כ-Product Card אמיתי.
6. לאפשר החלפת פריט, צבע או מידה.
7. לשמור את ההופעה.
8. להעביר פריטים נבחרים לסל.

הממשק לא יהיה Chatbot שמציג טקסט בלבד. הוא יציג רכיבים אינטראקטיביים מתוך Component Registry קבוע.

לדוגמה:

- `ProductCard`
- `ProductCarousel`
- `SizeSelector`
- `OutfitBuilder`
- `PriceRange`
- `ColorSelector`
- `CompareProducts`
- `CartSummary`

המודל יחזיר Structured Output לפי Schema מוגדר. השרת יאמת אותו באמצעות Zod ויאפשר רק רכיבים ופעולות שהוגדרו מראש. לא נאפשר למודל לייצר React, HTML או JavaScript חופשי.

### **3.7 Cart ו-Checkout**

**Cart**

- שינוי כמויות.
- שינוי Variant.
- הסרת מוצר.
- קופון.
- סיכום מחיר.
- עלות משלוח משוערת.
- מעבר ל-Checkout.

**Checkout**

- פרטי לקוח.
- כתובת משלוח.
- בחירת שיטת משלוח.
- הצגת מסים והנחות.
- בחירת אמצעי תשלום.
- אישור תנאים.
- ביצוע תשלום.
- מסך אישור.

אין לאפשר ל-Agent להשלים רכישה ללא אישור מפורש של המשתמש על ההזמנה והסכום הסופי. כל מחיר יחושב בשרת, וכל מלאי יאומת מחדש לפני יצירת ההזמנה.

### **3.8 Account**

המשתמש יוכל:

- לנהל פרטי משתמש.
- לשמור כתובות.
- לראות הזמנות.
- לעקוב אחר משלוחים.
- לפתוח בקשת החזרה או החלפה.
- לשמור Wishlist.
- לנהל Fit Profile.
- לצפות ב-Outfits ששמר.
- לנהל העדפות AI ופרטיות.

### **3.9 Admin Dashboard**

ממשק הניהול יכלול:

| מודול         | תפקיד                                         |
| ------------- | --------------------------------------------- |
| Dashboard     | מכירות, הזמנות, מלאי ונתונים עסקיים           |
| Products      | יצירה ועדכון מוצרים                           |
| Variants      | ניהול צבעים, מידות ו-SKUs                     |
| Inventory     | ניהול מלאי ומיקומי מלאי                       |
| Orders        | ניהול הזמנות                                  |
| Customers     | ניהול לקוחות                                  |
| Promotions    | קופונים ומבצעים                               |
| Collections   | ניהול קטגוריות וקולקציות                      |
| Content       | באנרים, עמודי תוכן וקמפיינים                  |
| AI Management | Prompts, Tools, Model Routing ו-Feature Flags |
| AI Analytics  | שימוש ב-Agents, עלויות, איכות ותקלות          |
| VTON Jobs     | עבודות יצירת תמונות, סטטוסים ותקלות           |
| Settings      | הרשאות, ספקים, משלוחים ותשלומים               |

## **4. ארכיטקטורת ה-Backend**

### **4.1 מבנה הפרויקט**

מומלץ להשתמש ב-Monorepo באמצעות `pnpm` ו-`Turborepo`.

```
fashion-platform/
│
├── apps/
│   ├── storefront/             # Next.js Storefront
│   ├── admin/                  # Admin UI
│   ├── commerce/               # Medusa Backend
│   └── worker/                 # Background Jobs
│
├── packages/
│   ├── ui/                     # Shared UI Components
│   ├── schemas/                # Zod Schemas
│   ├── types/                  # Shared TypeScript Types
│   ├── api-client/             # Typed API Client
│   ├── agent-tools/            # Agent Tool Definitions
│   ├── analytics/              # Event Definitions
│   └── config/                 # Shared Configurations
│
├── services/
│   ├── image-processing/       # Optional Python Service
│   └── vton-adapter/            # VTON Provider Integration
│
├── infrastructure/
│   ├── docker/
│   ├── migrations/
│   └── deployment/
│
└── docs/
    ├── architecture/
    ├── api/
    └── runbooks/
```

בשלב הראשון ניתן לאחד את `storefront` ו-`admin` לאפליקציית Next.js אחת, ואת `commerce` ו-`worker` להשאיר כתהליכים נפרדים. המבנה בתרשים מייצג גבולות לוגיים ולא מחייב ארבעה Deployments ביום הראשון.

### **4.2 מודולים ב-Backend**

| מודול           | אחריות                                 |
| --------------- | -------------------------------------- |
| Catalog         | מוצרים, קטגוריות, מותגים, צבעים ומידות |
| Pricing         | מחירים, מחירונים והנחות                |
| Inventory       | מלאי, Reservations וזמינות             |
| Cart            | עגלות, שורות מוצר וקופונים             |
| Checkout        | תהליך רכישה                            |
| Payment         | סליקה, אישורים והחזרים                 |
| Order           | הזמנות וסטטוסים                        |
| Customer        | משתמשים, כתובות והעדפות                |
| Search          | חיפוש טקסטואלי, סמנטי ותמונתי          |
| Recommendations | המלצות מוצרים ו-Outfits                |
| Fit Profile     | פרופיל מידות והתאמה                    |
| Agent Runtime   | הרצת Agents ו-Tool Calls               |
| Media           | העלאות, אחסון ועיבוד תמונות            |
| Notifications   | Email, SMS ועדכוני הזמנה               |

### **4.3 תכנון Database**

PostgreSQL תהיה מערכת האמת.

טבלאות עיקריות:

| טבלה                 | תוכן                      |
| -------------------- | ------------------------- |
| `products`           | מוצר בסיסי                |
| `product_variants`   | וריאנטים של מידה וצבע     |
| `product_images`     | תמונות מוצר               |
| `categories`         | קטגוריות                  |
| `brands`             | מותגים                    |
| `collections`        | קולקציות                  |
| `inventory_items`    | נתוני מלאי                |
| `inventory_levels`   | מלאי לפי מיקום            |
| `prices`             | מחיר לפי אזור/מטבע        |
| `customers`          | לקוחות                    |
| `customer_profiles`  | פרופיל והעדפות            |
| `fit_profiles`       | נתוני מידות               |
| `carts`              | עגלות                     |
| `cart_items`         | פריטי עגלה                |
| `orders`             | הזמנות                    |
| `order_items`        | שורות הזמנה               |
| `payments`           | תשלומים                   |
| `returns`            | החזרות                    |
| `wishlists`          | רשימות שמורות             |
| `outfits`            | הופעות שנוצרו             |
| `outfit_items`       | פריטים בהופעה             |
| `product_embeddings` | Embeddings לחיפוש         |
| `agent_sessions`     | שיחות Agent               |
| `agent_events`       | פעולות Agent לצורכי Audit |

יש להימנע מכפילות של נתוני מסחר בטבלאות AI. למשל, ה-Agent לא ישמור מחיר מוצר משלו. הוא יקבל את המחיר דרך Commerce API בכל פעם שנדרש.

### **4.4 Search Architecture**

החיפוש יתבצע בשלושה מסלולים:

1. **Keyword Search:** התאמת מילות חיפוש לשמות, מותגים ותיאורים.
2. **Semantic Search:** חיפוש לפי משמעות וכוונת המשתמש.
3. **Visual Search:** חיפוש לפי תמונה באמצעות Image Embeddings.

אחרי שליפת המועמדים, נבצע Ranking משולב לפי:

- התאמת טקסט.
- התאמה סמנטית.
- התאמת תמונה.
- התאמת קטגוריה.
- זמינות במידה.
- מחיר ותקציב.
- העדפות משתמש.

ה-Search API יחזיר רשימת מוצרים עם הסברים מובנים על התאמתם. הוא לא יחליט בעצמו על מחיר או מלאי — אלה יגיעו ממערכת המסחר.

## **5. שכבת ה-AI וה-Agentic Shopping**

ה-AI לא יהיה רכיב יחיד שמקבל את כל האחריות. נבנה מערכת שבה לכל Agent יש תחום אחריות מוגדר, Tools מוגדרים, הרשאות מוגבלות וקריטריונים להצלחה.

### **5.1 אילו Agents נבנה**

| Agent               | אחריות                                | פעולות מותרות                                  |
| ------------------- | ------------------------------------- | ---------------------------------------------- |
| Shopping Agent      | הבנת בקשת המשתמש וניהול חוויית הקנייה | הפעלת Agents אחרים, הצגת המלצות                |
| Search Agent        | חיפוש מוצרים                          | חיפוש בקטלוג, סינון, מיון                      |
| Styling Agent       | בניית Outfit                          | בחירת פריטים, החלפת פריטים, התאמת סגנון        |
| Sizing Agent        | המלצות מידה                           | ניתוח Fit Profile, Size Charts ונתוני מוצר     |
| Visual Search Agent | חיפוש לפי תמונה                       | הפקת Embeddings, איתור מוצרים דומים            |
| Product Assistant   | מענה על שאלות מוצר                    | שליפת פרטי מוצר, חומרים, הוראות טיפול ומדיניות |
| Cart Agent          | סיוע בהרכבת עגלה                      | הוספה או הסרה לאחר אישור מתאים                 |
| Order Support Agent | שירות לאחר רכישה                      | איתור הזמנה, הסבר סטטוס, פתיחת בקשת שירות      |

לא כל Agent חייב להיות תהליך נפרד או מודל נפרד. בחלק מהמקרים יהיה נכון להשתמש ב-Agent אחד עם Tools ממוקדים. נפריד Agents רק כשיש צורך אמיתי ב-State נפרד, הרשאות שונות או Workflow מורכב.

### **5.2 איך תיראה זרימת עבודה**

**User Request**

"תמצא לי Outfit לאירוע בתקציב של 800 ש״ח"

**Shopping Agent**

מחלץ כוונה, תקציב, אירוע והעדפות

**Search Agent**

מאתר פריטים

**Styling Agent**

מרכיב הופעה

**Commerce Validation**

מחיר, מלאי, מידות, תקציב וזמינות אמיתית

**GenUI Response**

Product Cards + Outfit Builder + פעולות משתמש

ה-Agent לא יחזיר רק טקסט כמו "מצאתי לך חולצה". הוא יחזיר רשימת Product IDs ונתונים מובנים. השרת יטען את פרטי המוצרים ממערכת המסחר, יוודא זמינות ומחיר, ורק אז יציג אותם.

### **5.3 LangGraph.js מול State Machine**

נשתמש בשתי גישות, בהתאם לסוג התהליך:

| תהליך           | פתרון                          | הסיבה                                  |
| --------------- | ------------------------------ | -------------------------------------- |
| חיפוש מוצר פשוט | פונקציה רגילה                  | אין צורך ב-Agent                       |
| הוספה לסל       | Deterministic Workflow         | פעולה מסחרית שדורשת עקביות             |
| Checkout        | Deterministic State Machine    | תהליך עם מצבים מוגדרים ופעולות קריטיות |
| Styling Agent   | LangGraph.js או Workflow ממוקד | יש branching, חיפוש חוזר והתאמות       |
| Shopping Agent  | LangGraph.js                   | ניהול State ותיאום בין Tools           |
| תמיכה בהזמנה    | Workflow מוגדר + LLM           | הבנת שפה טבעית, אך פעולות לפי הרשאות   |

LangGraph.js מתאים לניהול Graphs עם Conditional Edges, Cycles ו-Persistence באמצעות Checkpointing. הוא לא מחייב שנפעיל Container ייעודי בכל תרחיש, וניתן לפרוס אותו גם בסביבת Serverless כאשר תכנון ה-Execution וה-Checkpointer מתאים לכך.

**המלצה:** לא להפוך כל קריאת API ל-Agent. נשתמש ב-LangGraph.js רק בתהליכים שבהם ניהול State והחלטות בשלבים מוסיף ערך.

### **5.4 Vercel AI SDK ו-GenUI**

Vercel AI SDK יהיה שכבת האינטגרציה בין ה-Frontend לבין מודלי AI.

הוא ישמש ל:

- Streaming של תשובות.
- Tool Calling.
- Structured Output.
- תמיכה בספקי מודלים שונים.
- העברת אירועים לממשק המשתמש.

Structured Output מאפשר להגדיר Schema ולייצר אובייקטים מובנים שאפשר לאמת באמצעות Zod.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://ai-sdk.dev\&sz=32)

ai-sdk.dev+2



דוגמה לפלט פנימי שהמודל רשאי להחזיר:

```
const ShoppingResponseSchema = z.object({
  message: z.string(),
  components: z.array(
    z.discriminatedUnion("type", [
      z.object({
        type: z.literal("product_list"),
        productIds: z.array(z.string()),
      }),
      z.object({
        type: z.literal("outfit"),
        productIds: z.array(z.string()),
        explanation: z.string(),
      }),
      z.object({
        type: z.literal("clarification"),
        question: z.string(),
      }),
    ])
  ),
});
```

זהו חוזה נתונים, לא קוד UI. ה-Frontend ממפה כל `type` לרכיב React שכבר פיתחנו. כל Product ID נבדק מול מערכת המסחר לפני הצגתו.

AG-UI יכול להיכנס בהמשך אם נרצה פרוטוקול אחיד לאירועי Agent, מצב ריצה ואינטראקציות דו-כיווניות בין Frontend ל-Agent Runtime. הוא אינו תחליף ל-Component Registry ואינו מחייב את המערכת להפיק UI מקוד חופשי.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://github.com\&sz=32)

GitHub



### **5.5 Model Routing — בחירת מודל לפי משימה**

לא נקבע מודל אחד לכל האתר. נבנה שכבת Model Router שמאפשרת להחליף מודלים ולנתב משימות לפי איכות, Latency ועלות.

| Tier                    | סוג משימה                                               | מאפייני המודל הדרושים                            |
| ----------------------- | ------------------------------------------------------- | ------------------------------------------------ |
| Tier 1 — Fast           | סיווג כוונה, חילוץ פילטרים, שאלות פשוטות                | Latency נמוך, עלות נמוכה, Structured Output אמין |
| Tier 2 — Balanced       | חיפוש בשפה טבעית, המלצות, שאלות מוצר                    | הבנת הקשר טובה ו-Tool Calling                    |
| Tier 3 — Reasoning      | בניית Outfit מורכב, השוואות מרובות אילוצים, תכנון תהליך | יכולת Reasoning גבוהה                            |
| Vision                  | הבנת תמונה, תיאור פריט וחילוץ מאפיינים                  | Multimodal Vision                                |
| Embeddings              | חיפוש סמנטי ותמונתי                                     | איכות Retrieval, תמיכה בשפות ובדומיין            |
| Image Generation / VTON | יצירת תמונות והדמיית לבישה                              | Fidelity לבגד, זהות ותנאי שימוש מסחריים          |

המודלים הספציפיים ייבחרו לפי Benchmark שנריץ לפני השקה. לא נכניס שמות גרסאות למסמך כעובדה בלי לאמת זמינות, API, מחיר ותנאי שימוש מול ספק המודל.

לכל משימה נמדוד:

- Success Rate.
- Tool Call Accuracy.
- Structured Output Validity.
- P50/P95 Latency.
- Cost per successful task.
- Hallucination Rate.
- שיעור Fallback למודל אחר.

### **5.6 MCP — אינטגרציה עם Tools חיצוניים**

MCP יאפשר לחבר Agents לשרתים וכלים חיצוניים באמצעות ממשק סטנדרטי.

במערכת שלנו הוא יכול לשמש בהמשך לחיבור:

- שירותי קטלוג חיצוניים.
- מערכות ERP.
- ספקי שילוח.
- מערכות שירות לקוחות.
- מערכות תוכן ומלאי.

אבל לא נשתמש ב-MCP כתחליף ל-Commerce API הפנימי. פעולות כמו שינוי מלאי, יצירת הזמנה או חיוב יתבצעו דרך שכבת שירות פנימית עם הרשאות, ולידציה ו-Audit.

## **6. Fashion AI — התאמת מידות, Styling ו-Virtual Try-On**

### **6.1 Fit Profile — פרופיל התאמה**

נבנה פרופיל מידות למשתמש. הוא יכלול רק מידע שהמשתמש מסר או הסכים לשמור.

שדות אפשריים:

- גובה.
- מידות גוף שהמשתמש בחר להזין.
- מידת חולצה ומכנסיים במותגים שונים.
- מידת נעליים.
- העדפת Fit: Slim, Regular, Relaxed או Oversized.
- מוצרים שנרכשו.
- משוב על התאמה: קטן, מדויק או גדול.

אין להניח שמידה מסוימת במותג אחד שווה לאותה מידה במותג אחר. נשמור Size Charts לפי מותג, קטגוריה ופריט.

### **6.2 Sizing Agent**

ה-Agent יקבל:

1. Fit Profile.
2. Size Chart של המוצר.
3. קטגוריית מוצר.
4. נתוני התאמה היסטוריים, אם קיימים.
5. העדפת המשתמש.

הוא יחזיר:

- מידה מומלצת.
- רמת ביטחון.
- הסבר קצר.
- האם מומלץ לבחור מידה גדולה או קטנה יותר.
- האם חסר מידע לצורך המלצה.

**חשוב:** בשלב הראשון זו תהיה מערכת המלצה, לא מדידה פיזית ולא הבטחה שהמוצר יתאים. נציג רמת ביטחון ונימוק, ולא נציג המלצה ודאית כשאין מספיק נתונים.

### **6.3 Visual Search**

המשתמש יוכל להעלות תמונה של פריט או Outfit ולבקש מוצרים דומים.

תהליך:

1. העלאת תמונה.
2. בדיקת סוג קובץ, גודל, אבטחה ותוכן.
3. יצירת Image Embedding.
4. חיפוש מועמדים ב-`pgvector`.
5. סינון לפי קטגוריה, מחיר, צבע, מידה ומלאי.
6. Ranking.
7. הצגת מוצרים דומים.

נבדוק מודלי Image Embeddings לפי איכות על תמונות אופנה אמיתיות — לא רק לפי Benchmark כללי. נצטרך להבדיל בין דמיון חזותי לבין התאמה מסחרית: מוצר שנראה דומה אך אינו במידה או בתקציב אינו בהכרח תוצאה טובה.

### **6.4 Virtual Try-On**

[Try-on API - Virtual Try-On API for Developers](https://images.openai.com/static-rsc-4/CmX2j7AxvzBAgnWyUEGlLNnsSTutxDzzRFyhUIAczQHm96ZGQOxJrG6oZnGyId2Uyei5bokWWmUvEFd3_gvRAwZC_-w10iSUJcRNA-BqB5vLXQhTKAccHQlpOA_pZqtJYdZITBWVLxQ5FJU7-f4qvZNoXqO-AT-XHk77qkJSwIA?purpose=inline)

[AI Virtual Try-On: How It's a Game-Changer](https://images.openai.com/static-rsc-4/Ar9pSgnTuxpktt2xgDo6ygrpkmD4FGzBSRYjTX84R6ZSLKi33V1nJyfba07k9tD0O6jcQrlMWEcI9JnVKKbJj0ATJiRt8GwxoR7-mlVuYqwxTuSAmtKzSCUr34_BeOUHh7SQ3y-H-4kYU1mOigT0tnmLfJD766_eE4oNyRj7nN8?purpose=inline)

[FASHN VTON v1.5 | Virtual Try-On Research | FASHN AI](https://images.openai.com/static-rsc-4/0vmGdkOvambHq4FdO9ndZHC7c0v5nNmJ95MHh-xfVXIz7Y-ZDw8lltmcm9GVRkeaef7q58fRoQzHhf0A0C9Ms3Octu4pzWllSdB09FKoYH_RzB2wMyN6Icve-uxTbqrvOKAZsfASSsBrwvGP7OP7kTgW6kB-Mbn-KGQL_4wsqfY?purpose=inline)

[Precision Fashion at Scale with Aeon Virtual Try On | Aeon Playbooks](https://images.openai.com/static-rsc-4/2Bsd0LBpF8sJUtU9DJZaHcBa9w5Czl2ogNh4BIoPqqmm6g1BuKC2vPa1iaYszVSpXgBikIXqNv_X83X6YqkmKiDka6F2-6NoffVWsbwYr8iOpf5Q0fxeqFFbrqumXlG7MfXdDFiCvTflG3JdhvK4LTgdpr6a9_-exKYJcO-4GUc?purpose=inline)

[Provador Virtual IA: Mude Roupas em Fotos Online Grátis!](https://images.openai.com/static-rsc-4/omr4AlP5NICUOv6kCzNnq1FS14jNITFoHJjuAzFDFgKiVoZVnCVutTW0gqB88JvpVeZFXy90lU4kwkcm8Qgah-qwBDKHLEu2hrXkRtFKuMABy6Ewp28HnDF6BkX_CYrcmRJH3qupztPwnNrjX-Wchfw9fyj9w3Fc0_EcVK9XXSk?purpose=inline)

[TryOnIA: AI Virtual Try‑On - AI try-on on every product. Shoppers see fit before checkout | Shopify App Store](https://images.openai.com/static-rsc-4/FgYpCmZ3UUmV3PP-10ujo5Su7fgwqFy7c4cuy84Ro1w6WjqCaBf7fCU5ArjERH0NCmuEDkSzWnEGjqsnxZB7cfRfyDssPb0gQ4INkFwzGh9ardtUE9Ml8OnPTmsUBaIENg4t1PslJAKGqo4teR6N4OjjORf4kfYHG-LX3AzOE2s?purpose=inline)

[Advanced AI Virtual Try On for Custom Model Outfits - Pic  Copilot](https://images.openai.com/static-rsc-4/fRSobwLxlTKW5cQXQQaKwyY4G8EdwFMYGoY2kxRhG3b8v6aSTAAtPB0dD18xcqFpVcUTs-CHlSG2gywe6ImkK_pcQfTo6WSfPuSZviI7XrrmI9Jfct7rKZbbPxcLmmE68SQ5Ss5dNlN-qGVf4-0kBYyLjLT17H6vE9wXaq2xiMA?purpose=inline)

[服装换装 - 图叮AI功能详情与教程](https://images.openai.com/static-rsc-4/FGu5wRcWebN915qgI-Pelt8hiC0lC3fsFg9R6PtXEraiYRgin-z5nwml3uetZks683jUoGh3EWtTrolRcOtYd8_vVjD6WMoO9el8RpUInMC0XNTYj21wQ5KOgfSgMalXYWlbXAwnDtT-Gw7NL1v8ZceSzvSbPrdEWWnQLOmnKjY?purpose=inline)

[ChronoTailor: Harnessing Attention Guidance for Fine-Grained Video Virtual Try-On](https://images.openai.com/static-rsc-4/eSf0Bojs7grehL_GQ2t300npqx_0KDgpsAQ6u_1Id4LnFOZXwEMAoIpyuCIh6ECroiLL80act-Cy32eZlUwyf-4xWtnVlSGAv6OWvMruCaEx8JxPFBbfPZM-bZbv9R1ZAjNJErWzbpLZPBUAy8_JX1lmemk3SDF-mAPQIdCKH_s?purpose=inline)

[FASHN VTON v1.5 | Virtual Try-On Research | FASHN AI](https://images.openai.com/static-rsc-4/qD8tReJfOGXUa9hBsQz-azvB96EQpEnL5kC5UDWTmzHECTwIQ1lzomIY_fzBKNb0cahCtK_VeszPMrk6tz5tVcQTvtXozt9vfRyLZdJLeCQLkxRBxo2r851EGIQUBg_WYFGkSAfrZolMNfcD_P62rsYWk1TYaUctGsEfbLWhszc?purpose=inline)

[AI Virtual Try-On Goes Mainstream at Zara and DRESSX Elevates the Standard](https://images.openai.com/static-rsc-4/g7ULTJRT7p78kwn6NnegetfaP_BEOYqmjH8vbfoj8T3UDb49i9HkNzEj_8y9FssXEitdod7JNG32dPkmMFvqC_ajCTy62QdbHXLZK54-pnLrYfwknUlDQGxB6qEC60PACg409cGGbLx5eAmYD-d3a56TzTg1I3Y4dYwWSR_fSI0?purpose=inline)

[How to Get On-Model Product Photos for Your Etsy, Shopify or Amazon Store Without a Photoshoot](https://images.openai.com/static-rsc-4/h-SZ__piakvI9UmXWwOn6b7BZ2TTI4FFK7f9MpICu_l6GVixGSgfT_1bldn91W-3QJrUA1QbJqhujoMa214HVgqiYiLpjIMC7SUcxLrZIVK6OFVisKk2vnnTjvBRjOgXk57Rdtrjtz5NrIlVBNKHJfIVN2RXaZuV2MYVnlvcf7U?purpose=inline)

[FASHN VTON v1.5 | Virtual Try-On Research | FASHN AI](https://images.openai.com/static-rsc-4/q63UYAxW53o9_-CVi0cSjo_91lkFHiv5kK_4Z9MalEv4dyF9nVsU53n9yKBmfKJBOjiXsf25tI78pOHvVBqOmhLin4hTBEMb3gxFvdJF1j9mjEJQ6FL8RPUIpQk1RbAC6FjQ7WK2Xu7QGbfCE5t4DiXgpjxkOYbZ73vAQRSbKTU?purpose=inline)

[AI Fashion Technology - The Complete Guide 2025](https://images.openai.com/static-rsc-4/DcGBEhBCvAzTVA4mtq7stFo5psNqer_Bhu9GV0267hStOYXtLxSfhs8GHd6I-6KLdUuUeeERosxKaWU5B1akB0JakZOyO3dCbynbSFq3DkwyVc6j6oZz3WY5AarMGjzQVL0mrViix-AinRm9G-ZLm-vgeBebIyjHC4t5fIi_KMA?purpose=inline)

[Product Features | Antla AI Virtual Try-On for Shopify](https://images.openai.com/static-rsc-4/ROJKieubXHki7m2Xzp2B4lMvAr3VmbJ4c8v8JtpWaE7yata2evMpZUCvtSvfZw8CDrlbwCB6r_oEjeo4OnV3vtIiN4uRmsfO7WCypxOBYAXC2zIMO0zMBxKbmUkNkldwYu_BLiuzWbrs1IN3br5nRPYOj30Ct1c2zd-jSgvKSwg?purpose=inline)

[FASHN Blog | FASHN Resolution Upgrade: Larger Outputs, Flexible Aspect Ratios, Same Speed](https://images.openai.com/static-rsc-4/t2XMK2k1AsHU363VJCfGkF88UORliAx_iFbxnmNDHe42occgTPE3DycA5e_g1IUyB9nRrHNx0dhgZvKVxzQ4E7YRORqJDM-lPOjVSmbzuR5IjPH2rHVJcDzmJhMreaFN_V7VaWC2Gsl7-oWD-guFtglKo4PHoyQ_VXSM0m-Qffw?purpose=inline)

VTON יהיה שלב מתקדם, לא תנאי להשקת החנות.

נבחן את FASHN.ai כספק ראשוני ל-PoC. התיעוד שלו מציג Endpoints ייעודיים ל-Virtual Try-On, לרבות גרסה מהירה לחוויות E-commerce וגרסה מתקדמת יותר.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://docs.fashn.ai\&sz=32)

FASHN Documentation+2



**תהליך VTON:**

1. המשתמש בוחר מוצר.
2. המשתמש מעלה תמונה או משתמש באפשרות Avatar מאושרת.
3. המערכת מציגה הסבר על עיבוד ושמירת תמונה ומבקשת הסכמה.
4. נוצר Job אסינכרוני.
5. התמונה מועברת לספק VTON.
6. התוצאה נשמרת ב-Object Storage.
7. המשתמש מקבל תוצאה עם אפשרות להמשיך לקנייה.

**הפרדה חשובה:** VTON לבגדים אינו זהה ל-Image Generation רגיל. המטרה היא לשמר את הפריט המקורי ככל האפשר — צבע, הדפס, גזרה, לוגו, מרקם ופרטים. יצירת תמונה יפה שאינה נאמנה למוצר אינה הצלחה.

נבצע בדיקות נפרדות לבגדים ולנעליים. לא נניח שמודל שמציג חולצה על אדם מסוגל להדגים באופן אמין התאמה של נעליים.

**תנאי כניסה ל-Production:**

- בדיקת איכות מול תמונות אמת.
- בדיקת Fidelity לפרטי מוצר.
- בדיקת API SLA, זמני עיבוד ועלות לתמונה.
- בדיקת רישוי וזכויות שימוש מסחריות.
- הגדרת Retention ומחיקת תמונות.
- טיפול בכשל ספק, Timeout ו-Retry.

## **7. תהליכים מסחריים קריטיים**

החלק הזה הוא הבסיס לאמינות האתר. אם הוא לא נכון, גם חוויית AI מצוינת לא תציל את המערכת.

### **7.1 מלאי ו-Inventory Reservation**

בכל הוספה לסל ניתן להציג זמינות, אבל מלאי אינו מובטח עד ביצוע Reservation לפי המדיניות העסקית.

במהלך Checkout:

1. השרת טוען מחדש את המלאי.
2. מתבצעת בדיקה אטומית של הכמות.
3. נוצרת Reservation עם תוקף מוגדר.
4. נוצר ניסיון תשלום.
5. לאחר אישור תשלום מתבצע אישור ההזמנה.
6. אם התשלום נכשל או פג תוקף ה-Reservation, משחררים את המלאי.

יש להגן מפני Race Conditions, למשל כאשר שני לקוחות מנסים לרכוש את היחידה האחרונה.

### **7.2 Payment Flow**

תהליך התשלום יהיה מבוסס State Machine:

```
CART
  |
  v
CHECKOUT_STARTED
  |
  v
INVENTORY_RESERVED
  |
  v
PAYMENT_PENDING
  |
  +----> PAYMENT_FAILED
  |          |
  |          v
  |      RELEASE_STOCK
  |
  v
PAYMENT_AUTHORIZED
  |
  v
ORDER_CONFIRMED
  |
  v
FULFILLMENT_PENDING
```

נשתמש ב-Idempotency Keys כדי למנוע חיובים כפולים וב-Webhook Signature Verification כדי לוודא שאירועי ספק התשלום אותנטיים.

נוסיף Outbox Pattern כדי להבטיח שאירועים כמו `OrderConfirmed` יישמרו בצורה עקבית ויועברו לתהליכים האסינכרוניים גם במקרה של כשל זמני.

### **7.3 Fallback Policy & SLAs**

| תקלה                   | התנהגות המערכת                                |
| ---------------------- | --------------------------------------------- |
| LLM לא זמין            | חזרה לחיפוש ולניווט רגילים                    |
| Agent Timeout          | הצגת הודעה, Retry מוגבל או מעבר ל-Search רגיל |
| Search Service תקול    | חיפוש טקסטואלי בסיסי או תוצאות פופולריות      |
| Embedding Service תקול | השבתת חיפוש סמנטי זמנית                       |
| VTON לא זמין           | הצגת תמונות המוצר הרגילות                     |
| Payment Provider תקול  | חסימת תשלום חדש והצגת אפשרות לנסות שוב        |
| Inventory Conflict     | עדכון הסל והודעה על חוסר זמינות               |
| Redis לא זמין          | מעבר להתנהגות מוגבלת ללא Cache, לפי רכיב      |
| Queue תקול             | שמירת Job ב-Outbox וניסיון חוזר               |

כל Fallback צריך להיות מתועד, מדיד ומוגבל. אין לבצע Retry אינסופי של פעולות בתשלום או הזמנה.

### **7.4 מיסוי ומחירים בישראל**

המערכת תנהל מסים דרך Tax Module והגדרות לפי מדינה, תאריך תחולה וסוג מוצר. אין להטמיע שיעור מע"מ כקבוע בקוד.

לצורך השקה בישראל, יש להגדיר את שיעור המע"מ הרלוונטי ולוודא אותו מול רשות המסים לפני Production. שיעור המע"מ בישראל עלה ל-18% החל מ-1 בינואר 2025; יש לנהל את השיעור ואת תאריך התחולה כנתוני תצורה ולא כערך קשיח.

## **8. Security, Privacy ו-Governance**

### **8.1 אבטחת Agents**

כל Tool יקבל:

- Schema קשיח לקלט.
- הרשאות מינימליות.
- בדיקת משתמש ו-Session.
- ולידציה בצד השרת.
- Rate Limit.
- Audit Log.
- Timeout וגבולות Retry.

נחלק את הכלים לשלוש רמות:

| רמת סיכון        | דוגמאות                               | מדיניות                  |
| ---------------- | ------------------------------------- | ------------------------ |
| Read-only        | חיפוש מוצרים, הצגת מחיר, בדיקת זמינות | ניתן להפעיל אוטומטית     |
| Reversible Write | שמירת Wishlist, שינוי סל              | הרשאה לפי מדיניות המשתמש |
| High-impact      | ביצוע תשלום, ביטול הזמנה, החזר כספי   | אישור מפורש ובדיקות שרת  |

### **8.2 הגנה מפני Prompt Injection**

נתוני קטלוג, ביקורות, תמונות, תיאורי מוצרים וקבצים שהועלו הם נתונים לא מהימנים.

ניישם:

- הפרדה בין System Instructions לבין Retrieved Content.
- Tool Allowlist.
- בדיקת הרשאות לכל Tool.
- הגבלת גישה לנתונים לפי משתמש.
- הגנה מפני SSRF והעלאות קבצים מסוכנות.
- בדיקת MIME Type וגודל קבצים.
- סריקת קבצים לפי הצורך.
- Audit של פעולות רגישות.

ה-Agent לא יוכל לשנות System Prompt, להרחיב הרשאות או להפעיל Tools שלא הוקצו לו.

### **8.3 פרטיות תמונות ו-Fit Profile**

תמונות אישיות ונתוני מידות מחייבים טיפול מחמיר:

- הסכמה נפרדת לשימוש בתמונות עבור VTON.
- הגדרת משך שמירה.
- אפשרות למחיקה.
- הפרדת תמונות משתמש מתמונות קטלוג.
- גישה מוגבלת לפי משתמש.
- הצפנה בתעבורה ובאחסון.
- אין להשתמש בתמונות לאימון מודלים ללא הסכמה מתאימה.

### **8.4 תפעול, Observability ו-Evaluation**

נמדוד שני סוגים נפרדים של הצלחה.

**AI Quality Metrics**

- Retrieval Recall\@K.
- NDCG.
- Faithfulness.
- Hallucination Rate.
- Tool Success Rate.
- Schema Validity.
- Correct Product Selection.

**Business Metrics**

- Conversion Rate.
- Add-to-Cart Rate.
- Average Order Value.
- Search-to-Purchase Rate.
- Return Rate.
- Size Exchange Rate.
- שימוש ב-AI לעומת מסלול קנייה רגיל.
- עלות AI להזמנה.

RAGAS וכלי Evaluation דומים מתאימים למדידת איכות Retrieval ותשובות, לא למדידת Conversion או החזרות. את המדדים העסקיים נמדוד באמצעות Product Analytics, אירועים עסקיים ו-A/B Testing.

המערכת תתעד Traces מקצה לקצה: בקשת המשתמש, Agent, Model, Tool Calls, Search, Commerce API ותוצאה. כך ניתן יהיה לזהות אם בעיה נוצרה במודל, בחיפוש, במלאי או בממשק.

## **9. שלבי המימוש — Roadmap**

הסדר חשוב: קודם בונים חנות מסחרית אמינה, אחר כך מוסיפים שכבת AI, ורק לאחר מכן יכולות תמונה מתקדמות. אין טעם לבנות Agent שממליץ על מוצרים לפני שיש קטלוג, מחירים, Variants ומלאי תקינים.

## **תוכנית מימוש מוצעת**

1. **Phase 1 — Foundation & Core Commerce**

   עדיפות קריטית

   תשתית מסחרית ומערכת נתונים
   - הקמת Monorepo וסביבות פיתוח.
   - הקמת Next.js ו-Medusa.
   - PostgreSQL, Redis ו-Object Storage.
   - מודל קטלוג, Variants, מחירים ומלאי.
   - משתמשים, Cart, Checkout, Orders.
   - אינטגרציית תשלומים ומשלוחים.
   - Admin Dashboard בסיסי.
   - Security, Logging ו-CI/CD.

   **תוצר:** חנות E-commerce שאפשר לבצע בה רכישה מלאה ללא AI.
2. **Phase 2 — Storefront & Discovery**

   חוויית הקנייה הרגילה
   - Homepage.
   - Collection Pages.
   - Product Pages.
   - Search ו-Filters.
   - Wishlist.
   - Account ו-Order History.
   - SEO, Mobile Responsiveness ו-Accessibility.
   - Product Analytics.

   **תוצר:** אתר מסחרי שלם עם חיפוש וגילוי מוצרים.
3. **Phase 3 — Agentic Shopping MVP**

   יכולת AI ראשונה

   שיחה שמביאה למוצרים אמיתיים
   - Vercel AI SDK.
   - Model Router.
   - Shopping Agent.
   - Search Agent.
   - Product Assistant.
   - Tool Calling מאובטח.
   - Structured Output.
   - GenUI Component Registry.
   - Streaming ו-Agent Session History.

   **תוצר:** משתמש יכול לתאר מה הוא מחפש ולקבל מוצרים אמיתיים עם אפשרות להוספה לסל.
4. **Phase 4 — Styling & Personalization**

   המלצות מותאמות אישית
   - Styling Agent.
   - Outfit Builder.
   - Complete the Look.
   - Fit Profile.
   - Sizing Agent בסיסי.
   - המלצות לפי העדפות והיסטוריה.
   - ניסויי A/B להשוואת חוויית AI למסלול הרגיל.

   **תוצר:** מערכת שמסוגלת לבנות הופעות ולהמליץ על מידות.
5. **Phase 5 — Visual AI**

   יכולות תמונה
   - Image Upload.
   - Visual Search.
   - Image Embeddings.
   - Similar Products.
   - VTON Proof of Concept.
   - בחינת ספקים ואיכות תוצאות.
   - ניהול Jobs, הסכמה ומחיקת תמונות.

   **תוצר:** חיפוש לפי תמונה ו-Virtual Try-On ניסיוני, בכפוף לאיכות ולתנאי הספק.
6. **Phase 6 — Production Scale & Advanced Agents**

   הרחבת יכולות ותפעול
   - Agent Evaluation Suite.
   - Advanced Model Routing.
   - LangGraph Persistence.
   - MCP Integrations.
   - שיפור Search Ranking.
   - Multi-region ו-Multi-currency לפי צורך.
   - שיפור ביצועים, Cache ו-Database Scaling.
   - Advanced Admin AI Analytics.

   **תוצר:** פלטפורמה שניתנת להרחבה ולתפעול בהיקף מסחרי.

### **9.1 הערכת זמנים**

הזמנים הם הערכת תכנון ראשונית לצוות מנוסה, ולא התחייבות ללוח זמנים. הם תלויים בגודל הצוות, מוכנות הקטלוג, ספקי התשלום והמשלוח ומורכבות העיצוב.

| שלב                            | הערכת זמן  |
| ------------------------------ | ---------- |
| Phase 1 — Core Commerce        | 4–6 שבועות |
| Phase 2 — Storefront           | 3–5 שבועות |
| Phase 3 — Agentic MVP          | 3–5 שבועות |
| Phase 4 — Styling & Sizing     | 3–5 שבועות |
| Phase 5 — Visual AI            | 3–6 שבועות |
| Phase 6 — Production Hardening | 3–5 שבועות |

חלק מהשלבים יכולים להתבצע במקביל לאחר שהוגדרו APIs וגבולות האחריות. אין לחבר אותם במקביל אם הדבר יוצר תלות לא יציבה בין רכיבים.

### **9.2 צוות מומלץ**

| תפקיד                      | אחריות                                        |
| -------------------------- | --------------------------------------------- |
| Tech Lead / Architect      | ארכיטקטורה, החלטות טכנולוגיות ו-Code Review   |
| Full-Stack Developer 1     | Next.js, UI ו-Storefront                      |
| Backend Developer          | Medusa, Database ו-Commerce APIs              |
| Full-Stack / AI Engineer   | Agents, Tool Calling ו-GenUI                  |
| UI/UX Designer             | Design System וחוויית משתמש                   |
| QA Engineer                | בדיקות מסחר, Regression ו-AI Evaluation       |
| DevOps / Platform Engineer | CI/CD, Monitoring ו-Production Infrastructure |

בצוות קטן אפשר לאחד תפקידים, אבל לא לוותר על אחריות מפורשת לאבטחה, בדיקות תשלום ואיכות AI.

## **10. Definition of Done — תנאי מוכנות להשקה**

לא נכריז על MVP מוכן רק מפני שהדפים נראים טוב. נדרוש עמידה בתנאים הבאים:

| תחום           | תנאי הצלחה                                          |
| -------------- | --------------------------------------------------- |
| Catalog        | מוצרים, Variants, תמונות, מידות ומחירים מוצגים נכון |
| Search         | חיפוש טקסטואלי, Filters ותוצאות רלוונטיות           |
| Cart           | שינוי כמויות ו-Variants ללא אובדן מידע              |
| Inventory      | אין מכירה מעבר למלאי הזמין                          |
| Checkout       | ניתן לבצע רכישה מלאה בסביבת Production              |
| Payments       | Webhooks מאומתים, Idempotency וטיפול בכשל           |
| Orders         | כל תשלום מוצלח מקושר להזמנה תקינה                   |
| Mobile         | חוויית שימוש מלאה במובייל                           |
| Accessibility  | ניווט מקלדת, Labels ו-Contrast תקינים               |
| SEO            | Metadata, Sitemap, Canonical ו-Structured Data      |
| AI             | אין הצגת מוצר שאינו קיים או מחיר שלא אומת           |
| GenUI          | כל רכיב מוצג מתוך Registry מאושר                    |
| Agent Security | אין גישה לא מורשית לפעולות או לנתוני משתמש          |
| Observability  | ניתן לעקוב אחר תקלות לאורך כל תהליך הקנייה          |
| Privacy        | מדיניות הסכמה, שמירה ומחיקת תמונות ונתונים          |

### **יעדי ביצועים ראשוניים**

אלה יעדי Engineering שנקבעים לפרויקט, ולא הבטחה לביצועים לפני מדידה:

| מדד                | יעד ראשוני                                         |
| ------------------ | -------------------------------------------------- |
| Storefront API P95 | פחות מ-300ms לפעולות קריאה נפוצות                  |
| Search P95         | פחות מ-500ms                                       |
| Add to Cart P95    | פחות מ-500ms                                       |
| LCP                | עד 2.5 שניות באחוזון 75                            |
| CLS                | עד 0.1                                             |
| INP                | עד 200ms                                           |
| Agent First Token  | פחות מ-1.5 שניות במשימות פשוטות, בכפוף למודל ולספק |
| Checkout           | ללא פעולות כפולות או אובדן הזמנה                   |

נמדוד את היעדים בסביבת Production עם עומסים אמיתיים. פעולות AI מורכבות ו-VTON יקבלו SLO נפרד, משום שהן תלויות בספקי מודלים ובזמני עיבוד.

## **11. החלטות שצריך לנעול לפני תחילת הפיתוח**

המסמך מגדיר ארכיטקטורת יעד, אבל יש כמה החלטות מוצריות שמשפיעות ישירות על המימוש:

1. **מודל עסקי:** האם מדובר במותג אחד, בחנות שמוכרת מותגים שונים, או ב-Marketplace עם מוכרים חיצוניים?
2. **קטלוג:** האם המוצרים והמלאי יוזנו ידנית, דרך ספקים, או דרך ERP/PIM קיים?
3. **תשלומים:** מי ספק הסליקה בישראל, ואילו אמצעי תשלום נדרשים?
4. **משלוחים:** מי ספק השילוח, והאם נדרשת תמיכה באיסוף עצמי?
5. **עיצוב:** האם יש Brand Guidelines, לוגו, צבעים, פונטים ושפה חזותית?
6. **שפות:** האם משיקים בעברית בלבד או בעברית ובאנגלית?
7. **מידע אישי:** האם נדרש Fit Profile כבר בגרסה הראשונה?
8. **VTON:** האם זו יכולת מרכזית במוצר העסקי או יכולת מתקדמת שנוסיף לאחר ההשקה?

ההמלצה שלי היא לא לעכב את תחילת העבודה על תשתית המסחר והעיצוב בגלל החלטות VTON או מודלים. אפשר לפתח את הליבה באופן שאינו תלוי בהן.

## **12. מקורות טכנולוגיים ותיעוד רשמי**

אלה המקורות שעליהם מבוססות הבחירות הטכנולוגיות במסמך. לפני קיבוע גרסאות בסביבת Production יש לבצע בדיקת Compatibility ולנעול גרסאות נתמכות.

| טכנולוגיה                 | תיעוד                                                                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Next.js App Router        | [Next.js App Router](https://nextjs.org/docs/app?utm_source=chatgpt.com)                                                        |
| Next.js Server Components | [Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components?utm_source=chatgpt.com) |
| Medusa Commerce Modules   | [Medusa Commerce Modules](https://docs.medusajs.com/learn/fundamentals/modules/commerce-modules?utm_source=chatgpt.com)         |
| Medusa Cart               | [Cart Module](https://docs.medusajs.com/resources/commerce-modules/cart?utm_source=chatgpt.com)                                 |
| Shopify Headless          | [Shopify Headless Commerce](https://shopify.dev/docs/storefronts/headless/overview?utm_source=chatgpt.com)                      |
| Vercel AI SDK             | [AI SDK Core](https://ai-sdk.dev/docs/ai-sdk-core/overview?utm_source=chatgpt.com)                                              |
| Structured Output         | [Generating Structured Data](https://ai-sdk.dev/docs/ai-sdk-core/generating-structured-data?utm_source=chatgpt.com)             |
| pgvector                  | [pgvector Documentation](https://github.com/pgvector/pgvector?utm_source=chatgpt.com)                                           |
| AG-UI                     | [AG-UI Protocol](https://github.com/ag-ui-protocol/ag-ui/blob/main/docs/introduction.mdx?utm_source=chatgpt.com)                |
| FASHN API                 | [FASHN API Documentation](https://docs.fashn.ai/?utm_source=chatgpt.com)                                                        |
| FASHN Try-On API          | [Try-On API Reference](https://docs.fashn.ai/api-reference?utm_source=chatgpt.com)                                              |

## **13. סיכום ההחלטה הארכיטקטונית**

## **ה-Stack שעליו נבנה**

**Frontend**

נבחר

Next.js + React + TypeScript + Tailwind CSS

**Commerce Backend**

Medusa.js

**Database & Search**

PostgreSQL + pgvector + Redis

**AI Layer**

Vercel AI SDK + LangGraph.js לפי צורך

**GenUI**

Zod Schemas + Component Registry + React Components

**Background Processing**

BullMQ + Redis + Object Storage

**Fashion AI**

Visual Search תחילה; FASHN.ai ל-VTON Proof of Concept

**Monitoring & Analytics**

OpenTelemetry + Sentry + Product Analytics

**סדר הבנייה המומלץ:**

1. Commerce Backend, Database, מלאי, תשלומים והזמנות.
2. Storefront מלא עם כל דפי החנות.
3. Search ו-Product Discovery.
4. Shopping Agent ו-GenUI.
5. Styling Agent ו-Sizing.
6. Visual Search.
7. VTON.
8. Scale, Evaluation ואינטגרציות מתקדמות.

העיקרון שמנחה את כל ההחלטות הוא שה-AI צריך לשפר את חוויית הקנייה, ולא להפוך את המערכת המסחרית לתלויה בו. גם אם כל ספקי ה-AI אינם זמינים, הלקוח עדיין צריך להיות מסוגל למצוא מוצר, לבחור מידה, לשלם, לקבל הזמנה ולנהל החזרה.

**המלצה מעשית לשלב הבא:** להפוך את המסמך הזה ל-Technical Implementation Specification הכולל Wireframes לכל דף, API Contracts, ERD מלא, State Machines ל-Checkout ול-Agents, ורשימת Tasks מסודרת ל-Sprint הראשון. כך אפשר יהיה לעבור מאפיון לתוכנית פיתוח שניתן להקצות למפתחים ולבצע בפועל.
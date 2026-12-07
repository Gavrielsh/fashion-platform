# תשלומים עם Grow

החנות סולקת דרך Grow (לשעבר משולם). הקוד נמצא ב-`apps/backend/src/modules/grow` ונרשם ב-Medusa כספק `pp_grow_grow`.

## איך זה עובד

1. בשלב התשלום הלקוח לוחץ "מעבר לתשלום מאובטח". השרת יוצר תהליך תשלום ב-Grow (`createPaymentProcess`) על **סכום העגלה כפי שחושב ב-Backend**, ומעביר את הלקוח לעמוד התשלום של Grow.
2. אחרי התשלום Grow שולח הודעת שרת-לשרת ל-`/hooks/payment/grow_grow`, ומחזיר את הלקוח ל-`/api/grow/return` בחנות.
3. **ההודעה של Grow אינה חתומה**, ולכן לא סומכים על התוכן שלה. בשני המסלולים השרת שואל את Grow ישירות (`getPaymentProcessInfo`) על התהליך שנשמר בסשן התשלום, ומאשר את ההזמנה רק אם יש עסקה בסטטוס "שולם" בסכום המלא.
4. אחרי אימות ההודעה השרת שולח `approveTransaction` כפי ש-Grow דורשת.
5. אם הלקוח סגר את הדפדפן אחרי התשלום, ההודעה מ-Grow עדיין יוצרת את ההזמנה.
6. החזרים מממשק הניהול של Medusa עוברים ל-`refundTransaction`.

## הגדרות (`apps/backend/.env`)

| משתנה | מה זה |
| --- | --- |
| `GROW_USER_ID`, `GROW_PAGE_CODE` | מזהים ש-Grow נותנת. יש ערכים נפרדים לסביבת בדיקה ול-Production |
| `GROW_API_URL` | ריק = סביבת הבדיקה של Grow. את כתובת ה-Production Grow מספקת אחרי אישור האינטגרציה |
| `STOREFRONT_URL`, `BACKEND_URL` | כתובות HTTPS ציבוריות. Grow לא מקבלת localhost, אז לבדיקה מקומית מול Grow צריך Tunnel (למשל ngrok) |

## פיתוח בלי חשבון Grow

`scripts/mock-grow-server.mjs` מדמה את ה-API של Grow. עם `GROW_API_URL=http://localhost:4010`, פתיחת קישור התשלום בדפדפן "משלמת" מיד ומחזירה לחנות. `scripts/smoke-grow.mjs` בודק את כל התהליך, כולל ניסיון לזייף הודעת תשלום. שניהם רצים ב-CI.

## לפני Production

- לקבל מ-Grow את `userId` ו-`pageCode` לסביבת הבדיקה, ולהריץ תשלום אמיתי בכרטיס הבדיקה `4580458045804580`.
- לוודא מול Grow את פורמט הודעת השרת-לשרת (התיעוד שלהם סותר את עצמו לגבי JSON מול טופס). הקוד מטפל בשניהם.
- Grow מאשרת מעבר ל-Production רק אחרי בדיקה שלהם. Bit, Apple Pay ו-Google Pay אין להם סביבת בדיקה, כלומר הם תמיד חיוב אמיתי.
- תשלומים (פריסה לתשלומים) וחשבוניות דרך Grow עדיין לא מחוברים.

תיעוד Grow: https://developers.grow.business/reference/the-process

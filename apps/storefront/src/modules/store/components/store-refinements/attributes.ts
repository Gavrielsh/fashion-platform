import { PRODUCT_INDEX_NAME, priceAttribute } from "@lib/search-client"

export const OPTION_VALUES_ATTRIBUTE = "option_values"
export const CATEGORY_ATTRIBUTE = "category"
// The index calls the product's tags "labels".
export const LABELS_ATTRIBUTE = "labels"

export const getSortOptions = (currencyCode: string) => {
  const minPrice = priceAttribute("min_price", currencyCode)

  return [
    { value: PRODUCT_INDEX_NAME, label: "רלוונטיות" },
    {
      value: `${PRODUCT_INDEX_NAME}/sort/created_at:desc`,
      label: "חדש באתר",
    },
    {
      value: `${PRODUCT_INDEX_NAME}/sort/${minPrice}:asc`,
      label: "מחיר: מהנמוך לגבוה",
    },
    {
      value: `${PRODUCT_INDEX_NAME}/sort/${minPrice}:desc`,
      label: "מחיר: מהגבוה לנמוך",
    },
    { value: `${PRODUCT_INDEX_NAME}/sort/title:asc`, label: "שם: א-ת" },
    { value: `${PRODUCT_INDEX_NAME}/sort/title:desc`, label: "שם: ת-א" },
  ]
}

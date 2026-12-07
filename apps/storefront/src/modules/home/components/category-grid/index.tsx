import { listCategories } from "@lib/data/categories"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

/** Top-level categories as large tiles. */
export default async function CategoryGrid() {
  const categories = await listCategories().catch(() => [])
  const visible = categories.filter((c) => c.handle && !c.parent_category)

  if (!visible.length) {
    return null
  }

  return (
    <section className="content-container py-12 small:py-16" aria-labelledby="categories-heading">
      <h2 id="categories-heading" className="mb-6 text-2xl font-semibold text-ui-fg-base">
        קטגוריות
      </h2>
      <ul className="grid grid-cols-2 gap-4 small:grid-cols-4">
        {visible.map((category) => (
          <li key={category.id}>
            <LocalizedClientLink
              href={`/categories/${category.handle}`}
              className="flex aspect-[4/3] items-end rounded-lg bg-ui-bg-subtle p-5 text-xl font-medium text-ui-fg-base transition-colors hover:bg-ui-bg-component-hover"
            >
              {category.name}
            </LocalizedClientLink>
          </li>
        ))}
      </ul>
    </section>
  )
}

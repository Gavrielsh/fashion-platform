import { listProducts } from "@lib/data/products"
import { HttpTypes } from "@medusajs/types"
import InteractiveLink from "@modules/common/components/interactive-link"
import ProductPreview from "@modules/products/components/product-preview"

/** The newest products, per the spec's "New Arrivals" home section. */
export default async function NewArrivals({ region }: { region: HttpTypes.StoreRegion }) {
  const {
    response: { products },
  } = await listProducts({
    regionId: region.id,
    queryParams: { limit: 8, order: "-created_at", fields: "*variants.calculated_price" },
  })

  if (!products?.length) {
    return null
  }

  return (
    <section className="content-container py-12 small:py-16" aria-labelledby="new-arrivals-heading">
      <div className="mb-8 flex items-baseline justify-between">
        <h2 id="new-arrivals-heading" className="text-2xl font-semibold text-ui-fg-base">
          חדש באתר
        </h2>
        <InteractiveLink href="/store?sortBy=created_at">לכל החדשים</InteractiveLink>
      </div>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-12 small:grid-cols-4">
        {products.map((product) => (
          <li key={product.id}>
            <ProductPreview product={product} region={region} />
          </li>
        ))}
      </ul>
    </section>
  )
}

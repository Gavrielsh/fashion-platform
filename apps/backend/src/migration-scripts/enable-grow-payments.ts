import { MedusaContainer } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { updateRegionsWorkflow } from "@medusajs/medusa/core-flows"
import { ISRAEL_STORE } from "../lib/israel-store"

const GROW_PROVIDER_ID = "pp_grow_grow"

/**
 * Offers Grow at checkout in an existing ILS region. Fresh databases get it from
 * initial-data-seed instead (this script can run before the seed has created the region).
 */
export default async function enableGrowPayments({ container }: { container: MedusaContainer }) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const { data: regions } = await query.graph({
    entity: "region",
    fields: ["id", "name", "currency_code", "payment_providers.id"],
    filters: { currency_code: ISRAEL_STORE.currencyCode },
  })

  for (const region of regions) {
    const current = (region.payment_providers ?? []).map((p) => p!.id)
    if (current.includes(GROW_PROVIDER_ID)) {
      continue
    }
    await updateRegionsWorkflow(container).run({
      input: {
        selector: { id: region.id },
        update: { payment_providers: [GROW_PROVIDER_ID, ...current] },
      },
    })
    logger.info(`Enabled Grow payments in region "${region.name}"`)
  }
}

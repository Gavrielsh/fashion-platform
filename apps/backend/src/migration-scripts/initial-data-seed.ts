import { MedusaContainer } from "@medusajs/framework"
import {
  ContainerRegistrationKeys,
  ModuleRegistrationName,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow,
  createInventoryLevelsWorkflow,
  createProductCategoriesWorkflow,
  createProductOptionsWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createStockLocationsWorkflow,
  createStoresWorkflow,
  createTaxRegionsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
} from "@medusajs/medusa/core-flows"
import { ISRAEL_STORE } from "../lib/israel-store"
import { DEFAULT_REGION_STORE_POLICIES } from "../lib/region-store-policies"

const IMAGE_BASE = "https://medusa-public-images.s3.eu-west-1.amazonaws.com"
const APPAREL_SIZES = ["S", "M", "L", "XL"]
const SHOE_SIZES = ["38", "39", "40", "41", "42", "43", "44", "45"]
/** Starting stock per variant. Kept small on purpose so stock limits are visible in testing. */
const INITIAL_STOCK = 20

type SeedProduct = {
  title: string
  handle: string
  description: string
  category: string
  material: string
  sizes: string[]
  colors: { name: string; code: string }[]
  price: number
  images: string[]
  skuPrefix: string
}

/** Category names shown in Hebrew, with Latin handles for clean URLs. */
const CATEGORY_HANDLES: Record<string, string> = {
  חולצות: "shirts",
  סווטשירטים: "sweatshirts",
  מכנסיים: "pants",
  נעליים: "shoes",
}

const PRODUCTS: SeedProduct[] = [
  {
    title: "חולצת טי בסיסית",
    handle: "basic-tee",
    description: "חולצת טי קלאסית מכותנה רכה, גזרה רגילה. מתאימה ליום-יום ולשילוב בכל הופעה.",
    category: "חולצות",
    material: "100% כותנה",
    sizes: APPAREL_SIZES,
    colors: [
      { name: "שחור", code: "BLK" },
      { name: "לבן", code: "WHT" },
    ],
    price: 89,
    images: ["tee-black-front.png", "tee-white-front.png"],
    skuPrefix: "TEE",
  },
  {
    title: "סווטשירט קפוצ'ון",
    handle: "hoodie",
    description: "סווטשירט עם כובע מבד עבה ונעים, גזרה רפויה.",
    category: "סווטשירטים",
    material: "80% כותנה, 20% פוליאסטר",
    sizes: APPAREL_SIZES,
    colors: [{ name: "שחור", code: "BLK" }],
    price: 199,
    images: ["sweatshirt-vintage-front.png"],
    skuPrefix: "HOOD",
  },
  {
    title: "מכנסי טרנינג",
    handle: "sweatpants",
    description: "מכנסי טרנינג נוחים עם גומי במותן ושרוך.",
    category: "מכנסיים",
    material: "80% כותנה, 20% פוליאסטר",
    sizes: APPAREL_SIZES,
    colors: [{ name: "שחור", code: "BLK" }],
    price: 179,
    images: ["sweatpants-gray-front.png"],
    skuPrefix: "PANT",
  },
  {
    title: "מכנסיים קצרים",
    handle: "shorts",
    description: "מכנסיים קצרים קלים לקיץ הישראלי.",
    category: "מכנסיים",
    material: "100% כותנה",
    sizes: APPAREL_SIZES,
    colors: [{ name: "שחור", code: "BLK" }],
    price: 129,
    images: ["shorts-vintage-front.png"],
    skuPrefix: "SHRT",
  },
  {
    title: "סניקרס לבנות",
    handle: "white-sneakers",
    description: "נעלי סניקרס לבנות ונקיות, מתאימות לשילוב עם כל הופעה יומיומית. מידות אירופאיות.",
    category: "נעליים",
    material: "עור סינתטי, סוליית גומי",
    sizes: SHOE_SIZES,
    colors: [{ name: "לבן", code: "WHT" }],
    // Placeholder image until real catalog photography is available.
    price: 349,
    images: ["tee-white-front.png"],
    skuPrefix: "SNKR",
  },
]

export default async function initial_data_seed({
  container,
}: {
  container: MedusaContainer
}) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const fulfillmentModuleService = container.resolve(
    ModuleRegistrationName.FULFILLMENT
  )
  const { currencyCode, countryCode } = ISRAEL_STORE

  logger.info("Seeding store data...")
  const {
    result: [defaultSalesChannel],
  } = await createSalesChannelsWorkflow(container).run({
    input: {
      salesChannelsData: [
        { name: "Online Store", description: "האתר הראשי" },
      ],
    },
  })

  const {
    result: [publishableApiKey],
  } = await createApiKeysWorkflow(container).run({
    input: {
      api_keys: [
        { title: "Storefront", type: "publishable", created_by: "" },
      ],
    },
  })

  await linkSalesChannelsToApiKeyWorkflow(container).run({
    input: { id: publishableApiKey.id, add: [defaultSalesChannel.id] },
  })

  await createStoresWorkflow(container).run({
    input: {
      stores: [
        {
          name: ISRAEL_STORE.storeName,
          supported_currencies: [
            {
              currency_code: currencyCode,
              is_default: true,
              is_tax_inclusive: ISRAEL_STORE.pricesIncludeTax,
            },
          ],
          default_sales_channel_id: defaultSalesChannel.id,
        },
      ],
    },
  })

  logger.info("Seeding region data...")
  const {
    result: [region],
  } = await createRegionsWorkflow(container).run({
    input: {
      regions: [
        {
          name: ISRAEL_STORE.regionName,
          currency_code: currencyCode,
          countries: [countryCode],
          payment_providers: ["pp_grow_grow", "pp_system_default"],
          is_tax_inclusive: ISRAEL_STORE.pricesIncludeTax,
          metadata: {
            ...DEFAULT_REGION_STORE_POLICIES,
            shipping_rate: ISRAEL_STORE.shipping.standard.amount,
            handling_days_max: 2,
            transit_days_min: 3,
            transit_days_max: 5,
          },
        },
      ],
    },
  })

  logger.info("Seeding tax regions...")
  await createTaxRegionsWorkflow(container).run({
    input: [
      {
        country_code: countryCode,
        provider_id: "tp_system",
        default_tax_rate: {
          name: ISRAEL_STORE.vat.name,
          code: ISRAEL_STORE.vat.code,
          rate: ISRAEL_STORE.vat.rate,
          metadata: { effective_from: ISRAEL_STORE.vat.effectiveFrom },
        },
      },
    ],
  })

  logger.info("Seeding stock location data...")
  const {
    result: [stockLocation],
  } = await createStockLocationsWorkflow(container).run({
    input: {
      locations: [
        {
          name: ISRAEL_STORE.warehouse.name,
          address: {
            city: ISRAEL_STORE.warehouse.city,
            country_code: countryCode.toUpperCase(),
            address_1: "",
          },
        },
      ],
    },
  })

  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
    [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
  })

  logger.info("Seeding fulfillment data...")
  // The default shipping profile is created by a core migration.
  const { data: shippingProfiles } = await query.graph({
    entity: "shipping_profile",
    fields: ["id"],
  })
  const shippingProfile = shippingProfiles[0]

  const fulfillmentSet = await fulfillmentModuleService.createFulfillmentSets({
    name: "משלוחים בישראל",
    type: "shipping",
    service_zones: [
      {
        name: "ישראל",
        geo_zones: [{ country_code: countryCode, type: "country" }],
      },
    ],
  })

  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
    [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
  })

  await createShippingOptionsWorkflow(container).run({
    input: Object.values(ISRAEL_STORE.shipping).map((option) => ({
      name: option.name,
      price_type: "flat" as const,
      provider_id: "manual_manual",
      service_zone_id: fulfillmentSet.service_zones[0].id,
      shipping_profile_id: shippingProfile.id,
      type: {
        label: option.name,
        description: option.description,
        code: option.code,
      },
      prices: [
        { currency_code: currencyCode, amount: option.amount },
        { region_id: region.id, amount: option.amount },
      ],
      rules: [
        { attribute: "enabled_in_store", value: "true", operator: "eq" as const },
        { attribute: "is_return", value: "false", operator: "eq" as const },
      ],
    })),
  })

  await linkSalesChannelsToStockLocationWorkflow(container).run({
    input: { id: stockLocation.id, add: [defaultSalesChannel.id] },
  })

  logger.info("Seeding product data...")
  const categoryNames = [...new Set(PRODUCTS.map((p) => p.category))]
  const { result: categories } = await createProductCategoriesWorkflow(
    container
  ).run({
    input: {
      product_categories: categoryNames.map((name) => ({
        name,
        handle: CATEGORY_HANDLES[name],
        is_active: true,
      })),
    },
  })

  // Size and color are shared options, so the storefront can filter every
  // category by them. Each product links only the values it comes in.
  const allSizes = [...new Set(PRODUCTS.flatMap((p) => p.sizes))]
  const allColors = [...new Set(PRODUCTS.flatMap((p) => p.colors.map((c) => c.name)))]
  const { result: sharedOptions } = await createProductOptionsWorkflow(container).run({
    input: {
      product_options: [
        { title: "מידה", values: allSizes },
        { title: "צבע", values: allColors },
      ],
    },
  })
  const { data: optionRows } = await query.graph({
    entity: "product_option",
    fields: ["id", "title", "values.id", "values.value"],
    filters: { id: sharedOptions.map((o) => o.id) },
  })
  const sizeOption = optionRows.find((o) => o.title === "מידה")!
  const colorOption = optionRows.find((o) => o.title === "צבע")!
  const valueIds = (option: typeof sizeOption, values: string[]) =>
    option.values!.filter((v) => values.includes(v!.value)).map((v) => v!.id)

  await createProductsWorkflow(container).run({
    input: {
      products: PRODUCTS.map((product) => ({
        title: product.title,
        handle: product.handle,
        description: product.description,
        material: product.material,
        status: ProductStatus.PUBLISHED,
        shipping_profile_id: shippingProfile.id,
        category_ids: [
          categories.find((c) => c.name === product.category)!.id,
        ],
        images: product.images.map((file) => ({ url: `${IMAGE_BASE}/${file}` })),
        options: [
          { id: sizeOption.id, value_ids: valueIds(sizeOption, product.sizes) },
          { id: colorOption.id, value_ids: valueIds(colorOption, product.colors.map((c) => c.name)) },
        ],
        variants: product.colors.flatMap((color) =>
          product.sizes.map((size) => ({
            title: `${size} / ${color.name}`,
            sku: `${product.skuPrefix}-${size}-${color.code}`,
            manage_inventory: true,
            options: { מידה: size, צבע: color.name },
            prices: [{ amount: product.price, currency_code: currencyCode }],
          }))
        ),
        sales_channels: [{ id: defaultSalesChannel.id }],
      })),
    },
  })

  logger.info("Seeding inventory levels...")
  const { data: inventoryItems } = await query.graph({
    entity: "inventory_item",
    fields: ["id"],
  })

  await createInventoryLevelsWorkflow(container).run({
    input: {
      inventory_levels: inventoryItems.map((item) => ({
        location_id: stockLocation.id,
        stocked_quantity: INITIAL_STOCK,
        inventory_item_id: item.id,
      })),
    },
  })

  logger.info("Finished seeding Israeli store data.")
}

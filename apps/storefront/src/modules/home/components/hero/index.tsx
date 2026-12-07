import { STORE_NAME, STORE_TAGLINE } from "@lib/brand"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import HeroSearch from "./hero-search"

/**
 * Typographic hero until campaign photography exists: brand line, the central
 * search bar from the spec (section 3.3) and shortcuts into the catalog.
 */
const Hero = () => {
  return (
    <section className="w-full border-b border-ui-border-base bg-ui-bg-subtle">
      <div className="content-container flex flex-col items-center gap-8 py-20 text-center small:py-32">
        <p className="txt-compact-small-plus uppercase tracking-widest text-ui-fg-muted">
          {STORE_NAME}
        </p>
        <h1 className="text-4xl font-semibold leading-tight text-ui-fg-base small:text-6xl">
          המראה הבא שלך מתחיל כאן
        </h1>
        <p className="max-w-xl text-lg text-ui-fg-subtle">{STORE_TAGLINE}</p>
        <HeroSearch />
        <div className="flex flex-wrap justify-center gap-3">
          <LocalizedClientLink
            href="/store"
            className="rounded-full bg-ui-fg-base px-6 py-3 text-ui-bg-base transition-opacity hover:opacity-90"
          >
            לכל המוצרים
          </LocalizedClientLink>
          <LocalizedClientLink
            href="/stylist"
            className="rounded-full border border-ui-border-strong px-6 py-3 text-ui-fg-base transition-colors hover:bg-ui-bg-base"
          >
            סטייליסט אישי
          </LocalizedClientLink>
          <LocalizedClientLink
            href="/categories/shoes"
            className="rounded-full border border-ui-border-strong px-6 py-3 text-ui-fg-base transition-colors hover:bg-ui-bg-base"
          >
            נעליים
          </LocalizedClientLink>
        </div>
      </div>
    </section>
  )
}

export default Hero

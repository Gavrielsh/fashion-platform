"use client"

import type { SearchClient } from "instantsearch.js"
import { useState } from "react"
import { Configure, InstantSearch } from "react-instantsearch"

import { PRODUCT_INDEX_NAME, searchClient } from "@lib/search-client"
import StoreHits from "@modules/store/components/store-hits"
import StoreRefinements from "@modules/store/components/store-refinements"
import StoreSearchBox from "@modules/store/components/store-search-box"

const PRODUCT_LIMIT = 12

const StoreTemplate = ({ currencyCode }: { currencyCode: string }) => {
  // On mobile the filters sit behind a toggle so products show first.
  const [filtersOpen, setFiltersOpen] = useState(false)

  return (
    <div className="py-6 content-container" data-testid="category-container">
      <div className="mb-8 text-2xl-semi">
        <h1 data-testid="store-page-title">כל המוצרים</h1>
      </div>

      <div className="flex flex-col small:flex-row small:items-start">
        <InstantSearch
          indexName={PRODUCT_INDEX_NAME}
          searchClient={searchClient as unknown as SearchClient}
          routing
          future={{ preserveSharedStateOnUnmount: true }}
        >
          <Configure hitsPerPage={PRODUCT_LIMIT} />
          <button
            type="button"
            className="mb-4 self-start rounded-full border border-ui-border-strong px-4 py-2 text-sm small:hidden"
            aria-expanded={filtersOpen}
            aria-controls="store-refinements"
            onClick={() => setFiltersOpen((open) => !open)}
          >
            {filtersOpen ? "הסתרת סינון ומיון" : "סינון ומיון"}
          </button>
          <div
            id="store-refinements"
            className={filtersOpen ? "block" : "hidden small:block"}
          >
            <StoreRefinements currencyCode={currencyCode} />
          </div>
          <div className="w-full min-w-0">
            <StoreSearchBox />
            <StoreHits
              hitsPerPage={PRODUCT_LIMIT}
              currencyCode={currencyCode}
            />
          </div>
        </InstantSearch>
      </div>
    </div>
  )
}

export default StoreTemplate

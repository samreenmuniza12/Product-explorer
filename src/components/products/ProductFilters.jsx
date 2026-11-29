const controlClass = 'min-h-11 w-full min-w-0 rounded-xl border border-black/15 bg-white px-3 py-2.5 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6d48e5]'

export default function ProductFilters({ filters, categories, invalidRange, onChange, onClear, hasFilters }) {
  return (
    <div className="mb-6 rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="min-w-0 sm:col-span-2 lg:col-span-2">
          <label htmlFor="product-search" className="mb-2 block text-sm font-medium">Search products</label>
          <input id="product-search" type="search" value={filters.q}
            onChange={event => onChange('q', event.target.value)}
            placeholder="Search by product name" className={controlClass} />
        </div>
        <div className="min-w-0">
          <label htmlFor="product-category" className="mb-2 block text-sm font-medium">Category</label>
          <select id="product-category" value={filters.category} onChange={event => onChange('category', event.target.value)} className={controlClass}>
            <option value="all">All categories</option>
            {categories.map(category => <option key={category} value={category}>{category.replaceAll('-', ' ').replace(/\b\w/g, letter => letter.toUpperCase())}</option>)}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="product-sort" className="mb-2 block text-sm font-medium">Sort by</label>
          <select id="product-sort" value={filters.sort} onChange={event => onChange('sort', event.target.value)} className={controlClass}>
            <option value="default">Default order</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="name-asc">Name: A to Z</option>
          </select>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-black/10 pt-4">
        <fieldset className="w-full min-w-0 sm:max-w-sm">
          <legend className="mb-2 text-sm font-medium">Price range (USD)</legend>
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <label htmlFor="min-price" className="sr-only">Minimum price</label>
              <input id="min-price" type="number" min="0" step="any" value={filters.min}
                onChange={event => onChange('min', event.target.value)} placeholder="Min price"
                aria-invalid={invalidRange} aria-describedby={invalidRange ? 'price-error' : undefined} className={controlClass} />
            </div>
            <div className="min-w-0">
              <label htmlFor="max-price" className="sr-only">Maximum price</label>
              <input id="max-price" type="number" min="0" step="any" value={filters.max}
                onChange={event => onChange('max', event.target.value)} placeholder="Max price"
                aria-invalid={invalidRange} aria-describedby={invalidRange ? 'price-error' : undefined} className={controlClass} />
            </div>
          </div>
          {invalidRange && <p id="price-error" role="alert" className="mt-2 text-sm text-red-700">Enter non-negative prices, with maximum equal to or greater than minimum.</p>}
        </fieldset>
        <button type="button" onClick={onClear} disabled={!hasFilters}
          className="min-h-11 rounded-lg px-3 text-sm font-semibold text-[#5835c4] underline underline-offset-4 enabled:hover:bg-[#f2edff] disabled:text-[#716f68] disabled:no-underline">Clear filters</button>
      </div>
    </div>
  )
}

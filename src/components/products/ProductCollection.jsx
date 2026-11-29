import { useEffect, useRef, useState } from 'react'
import { getProducts } from '../../services/productApi'
import ProductCard from './ProductCard'
import ProductFilters from './ProductFilters'

const BATCH_SIZE = 12
const DEFAULT_FILTERS = { q: '', category: 'all', sort: 'default', min: '', max: '' }

function readFilters() {
  const params = new URLSearchParams(window.location.search)
  return Object.fromEntries(Object.entries(DEFAULT_FILTERS).map(([key, fallback]) => [key, params.get(key) || fallback]))
}

export default function ProductCollection() {
  const [products, setProducts] = useState([])
  const [status, setStatus] = useState('loading')
  const [attempt, setAttempt] = useState(0)
  const [filters, setFilters] = useState(readFilters)
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE)
  const firstNewIndex = useRef(null)
  const firstNewCard = useRef(null)
  const categories = [...new Set(products.map(product => product.category))].sort((a, b) => a.localeCompare(b))
  const hasFilters = Object.entries(DEFAULT_FILTERS).some(([key, value]) => filters[key] !== value)

  useEffect(() => {
    const url = new URL(window.location.href)
    for (const [key, value] of Object.entries(filters)) {
      if (value === DEFAULT_FILTERS[key]) url.searchParams.delete(key)
      else url.searchParams.set(key, value)
    }
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url)
  }, [filters])

  useEffect(() => {
    const controller = new AbortController()
    async function loadProducts() {
      try {
        const items = await getProducts(controller.signal)
        if (controller.signal.aborted) return
        setProducts(items)
        setStatus('success')
      } catch {
        if (!controller.signal.aborted) setStatus('error')
      }
    }
    loadProducts()
    return () => controller.abort()
  }, [attempt])

  useEffect(() => {
    if (firstNewIndex.current !== null) {
      firstNewCard.current?.focus()
      firstNewIndex.current = null
    }
  }, [visibleCount])

  function changeFilter(key, value) {
    firstNewIndex.current = null
    setFilters(current => ({ ...current, [key]: value }))
    setVisibleCount(BATCH_SIZE)
  }

  function clearFilters() {
    firstNewIndex.current = null
    setFilters({ ...DEFAULT_FILTERS })
    setVisibleCount(BATCH_SIZE)
  }

  const minimum = filters.min === '' ? 0 : Number(filters.min)
  const maximum = filters.max === '' ? Infinity : Number(filters.max)
  const invalidRange = !Number.isFinite(minimum) || (filters.max !== '' && !Number.isFinite(maximum)) || minimum < 0 || maximum < 0 || minimum > maximum
  const query = filters.q.trim().toLowerCase()
  const matches = products.filter(product => !invalidRange &&
    product.name.toLowerCase().includes(query) &&
    (filters.category === 'all' || product.category === filters.category) &&
    product.price >= minimum && product.price <= maximum,
  ).sort((a, b) => {
    if (filters.sort === 'price-asc') return a.price - b.price
    if (filters.sort === 'price-desc') return b.price - a.price
    if (filters.sort === 'name-asc') return a.name.localeCompare(b.name)
    return 0
  })
  const visibleProducts = matches.slice(0, visibleCount)

  return (
    <div className="mt-5" aria-busy={status === 'loading'}>
      {status === 'loading' && <p role="status" className="py-12 text-center text-[#66665f]">Loading products...</p>}
      {status === 'error' && (
        <div className="rounded-2xl border border-black/10 bg-white p-8 text-center">
          <p role="alert">Products could not be loaded. Check your connection and try again.</p>
          <button type="button" onClick={() => { setStatus('loading'); setAttempt(value => value + 1) }}
            className="mt-5 min-h-11 rounded-full bg-[#25251f] px-6 py-3 text-sm font-medium text-white">Retry</button>
        </div>
      )}
      {status === 'success' && (
        <>
          <ProductFilters filters={filters} categories={categories} invalidRange={invalidRange}
            onChange={changeFilter} onClear={clearFilters} hasFilters={hasFilters} />
          <p role="status" className="mb-5 text-sm text-[#66665f]">
            {products.length === 0 ? 'No products available right now.' : invalidRange ? 'Check the price range to see products.'
              : matches.length === 0 ? 'No matching products. Try another search or clear the filters.'
                : `Showing ${visibleProducts.length} of ${matches.length} products${hasFilters ? ` matching your filters (${products.length} in the catalog)` : ''}.`}
          </p>
          {matches.length === 0 && products.length > 0 && !invalidRange && (
            <div className="rounded-2xl border border-dashed border-black/20 bg-white px-6 py-10 text-center">
              <h3 className="text-xl font-semibold">Nothing here just yet</h3>
              <p className="mt-2 text-base text-[#66665f]">Try a broader search or reset your filters.</p>
              <button type="button" onClick={clearFilters} className="mt-5 min-h-11 rounded-full bg-[#6d48e5] px-5 py-2.5 font-semibold text-white">Reset filters</button>
            </div>
          )}
          <ul aria-label="Product collection" className="grid list-none grid-cols-1 gap-5 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {visibleProducts.map((product, index) => (
              <li key={product.id} tabIndex={-1} ref={node => { if (index === firstNewIndex.current) firstNewCard.current = node }} className="rounded-2xl">
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
          {visibleProducts.length < matches.length && (
            <div className="mt-8 flex justify-center">
              <button type="button" onClick={() => { firstNewIndex.current = visibleCount; setVisibleCount(count => count + BATCH_SIZE) }}
                className="min-h-11 rounded-full border border-[#6d48e5] bg-white px-8 py-3 font-semibold text-[#5835c4] hover:bg-[#f2edff]">Load more products</button>
            </div>
          )}
          <p className="mt-6 text-center text-sm text-[#66665f]">Demo catalog powered by DummyJSON. Checkout is a simulation.</p>
        </>
      )}
    </div>
  )
}

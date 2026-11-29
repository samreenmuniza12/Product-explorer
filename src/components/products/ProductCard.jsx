import { currency } from '../../utils/currency'
import { getProductDetailsUrl, navigateOnClick } from '../../utils/productNavigation'

export default function ProductCard({ product }) {
  const detailsUrl = getProductDetailsUrl(product.id)

  return (
    <article className="h-full overflow-hidden rounded-2xl border border-black/10 bg-white">
      <div className="aspect-[4/3] bg-[#eeeee8] p-6 sm:p-8">
        <img
          src={product.image}
          alt={product.name}
          width="400"
          height="300"
          loading="lazy"
          className="h-full w-full object-contain"
        />
      </div>

      <div className="p-5">
        <p className="text-sm font-medium tracking-wide text-[#716f68] uppercase">
          {product.category.replaceAll('-', ' ')}
        </p>
        <h3 className="mt-2 text-lg leading-snug font-semibold tracking-tight">
          {product.name}
        </h3>
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-black/10 pt-4">
          <p className="text-lg font-semibold">
            {currency.format(product.price)}
          </p>
          <span className="text-xs text-[#716f68]">USD</span>
        </div>
        <a
          href={detailsUrl}
          aria-label={`View details for ${product.name}`}
          onClick={(event) => navigateOnClick(event, detailsUrl)}
          className="mt-4 inline-flex rounded-sm text-sm font-medium text-[#6d48e5] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6d48e5]"
        >
          View details
        </a>
      </div>
    </article>
  )
}

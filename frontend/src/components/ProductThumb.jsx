import ProductArt from './ProductArt'

export default function ProductThumb({ product }) {
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-soft text-muted">
      <ProductArt product={product} className={product?.photo ? 'h-full w-full object-cover' : 'h-6 w-6'} />
    </span>
  )
}

import ProductArt from './ProductArt'

export default function ProductThumb({ product }) {
  return (
    <span className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl bg-primary-soft">
      <ProductArt product={product} className="h-11 w-11" />
    </span>
  )
}

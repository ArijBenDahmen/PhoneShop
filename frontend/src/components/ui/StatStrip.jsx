export default function StatStrip({ title, items }) {
  return (
    <section className="border-b border-line pb-4">
      {title ? <h2 className="mb-3 text-[15px] font-bold text-ink">{title}</h2> : null}
      <dl className="grid grid-cols-2 gap-y-4 sm:flex">
        {items.map((item) => (
          <div key={item.label} className="min-w-0 flex-1 px-4 even:border-s even:border-line max-sm:odd:ps-0 sm:border-s sm:border-line sm:first:border-s-0 sm:first:ps-0">
            <dt className="text-xs text-muted">{item.label}</dt>
            <dd className="mt-1 break-words text-xl font-bold text-ink">{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

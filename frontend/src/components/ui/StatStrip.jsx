export default function StatStrip({ title, items }) {
  return (
    <section>
      {title ? <h2 className="font-display mb-3 text-lg font-semibold text-ink">{title}</h2> : null}
      <dl className="card grid grid-cols-2 gap-y-4 py-4 sm:flex">
        {items.map((item) => (
          <div key={item.label} className="min-w-0 flex-1 px-4 even:border-s even:border-line sm:border-s sm:border-line sm:px-5 sm:first:border-s-0">
            <dt className="text-xs text-muted">{item.label}</dt>
            <dd className="font-display mt-1 break-words text-xl font-semibold text-ink">{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

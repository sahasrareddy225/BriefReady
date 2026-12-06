const VARIANT_STYLES = {
  confirmed: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-600',
  },
  unclear: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
  },
  missing: {
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-600',
  },
}

function AnalysisListCard({
  title,
  description,
  items = [],
  variant = 'confirmed',
  emptyMessage = 'No items identified.',
}) {
  const styles = VARIANT_STYLES[variant] ?? VARIANT_STYLES.confirmed

  return (
    <section className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          {description && (
            <p className="mt-0.5 text-xs text-slate-500">{description}</p>
          )}
        </div>
        <span
          className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium ${styles.badge}`}
        >
          {items.length}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-slate-500">{emptyMessage}</p>
      ) : (
        <ul className="space-y-2.5 text-sm leading-relaxed text-slate-700">
          {items.map((item, index) => (
            <li key={`${title}-${index}`} className="flex items-start gap-2.5">
              <span
                className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${styles.dot}`}
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default AnalysisListCard


const CATEGORY_STYLES = {
  confirmed: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  unclear: 'border-amber-200 bg-amber-50 text-amber-800',
  missing: 'border-rose-200 bg-rose-50 text-rose-700',
}

function SupportingPhrasesCard({ phrases = [] }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Supporting Phrases from Original Request
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Direct excerpts from the client message that anchor this analysis.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700">
          {phrases.length}
        </span>
      </div>

      {phrases.length === 0 ? (
        <p className="text-sm text-slate-500">
          No supporting phrases extracted.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {phrases.map((entry, index) => (
            <li
              key={`phrase-${index}`}
              className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <blockquote className="border-l-2 border-indigo-500 pl-3 text-sm font-medium text-slate-800">
                  {entry.phrase}
                </blockquote>
                {entry.category && (
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                      CATEGORY_STYLES[entry.category] ??
                      'border-slate-200 bg-slate-100 text-slate-700'
                    }`}
                  >
                    {entry.category}
                  </span>
                )}
              </div>
              {entry.note && (
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {entry.note}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default SupportingPhrasesCard


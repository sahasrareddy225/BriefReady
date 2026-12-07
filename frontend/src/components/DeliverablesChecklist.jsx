import { useState } from 'react'

function DeliverablesChecklist({
  items = [],
  onToggleItem,
  onEditItem,
  onAddItem,
  onRemoveItem,
}) {
  const [newItemText, setNewItemText] = useState('')

  const completedCount = items.filter((item) => item.completed).length

  function handleAddSubmit(event) {
    event.preventDefault()
    const trimmed = newItemText.trim()
    if (!trimmed) return
    onAddItem(trimmed)
    setNewItemText('')
  }

  return (
    <section
      aria-labelledby="deliverables-checklist-heading"
      className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2
            id="deliverables-checklist-heading"
            className="text-base font-semibold text-slate-900 sm:text-lg"
          >
            Deliverables Checklist
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Click any deliverable to edit its wording, mark progress, or add new
            items.
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700">
          {completedCount}/{items.length} done
        </span>
      </div>

      {items.length === 0 ? (
        <p className="mb-4 rounded-lg border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500">
          No deliverables listed yet. Add one below.
        </p>
      ) : (
        <ul className="mb-4 space-y-2">
          {items.map((item, index) => (
            <li
              key={item.id}
              className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-600/15"
            >
              <input
                id={`deliverable-check-${item.id}`}
                type="checkbox"
                checked={item.completed}
                onChange={() => onToggleItem(item.id)}
                aria-label={`Mark deliverable ${index + 1} as ${
                  item.completed ? 'incomplete' : 'complete'
                }`}
                className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
              />
              <label htmlFor={`deliverable-text-${item.id}`} className="sr-only">
                Deliverable {index + 1}
              </label>
              <input
                id={`deliverable-text-${item.id}`}
                type="text"
                value={item.text}
                onChange={(event) => onEditItem(item.id, event.target.value)}
                className={`min-w-0 flex-1 bg-transparent text-sm focus:outline-none ${
                  item.completed
                    ? 'text-slate-400 line-through'
                    : 'text-slate-800'
                }`}
              />
              {item.isProposed === true && (
                <span className="shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                  Proposed
                </span>
              )}
              <button
                type="button"
                onClick={() => onRemoveItem(item.id)}
                aria-label={`Remove deliverable ${index + 1}`}
                className="shrink-0 rounded p-1 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleAddSubmit} className="mt-auto flex gap-2">
        <label htmlFor="new-deliverable-input" className="sr-only">
          Add a new deliverable
        </label>
        <input
          id="new-deliverable-input"
          type="text"
          value={newItemText}
          onChange={(event) => setNewItemText(event.target.value)}
          placeholder="Add a deliverable item..."
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!newItemText.trim()}
          className="shrink-0 rounded-lg border border-slate-300 bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-45"
        >
          Add Item
        </button>
      </form>
    </section>
  )
}

export default DeliverablesChecklist


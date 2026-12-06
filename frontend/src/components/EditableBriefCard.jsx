import CopyButton from './CopyButton.jsx'

function EditableBriefCard({
  briefText,
  originalBriefText,
  onChangeBrief,
  onResetBrief,
}) {
  const isEdited = briefText !== originalBriefText

  return (
    <section
      aria-labelledby="editable-brief-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2
              id="editable-brief-heading"
              className="text-base font-semibold text-slate-900 sm:text-lg"
            >
              Editable Project Brief
            </h2>
            {isEdited && (
              <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                Edited
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Refine wording, scope boundaries, or assumptions before sharing with
            the client.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isEdited && (
            <button
              type="button"
              onClick={onResetBrief}
              className="rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              Reset
            </button>
          )}
          <CopyButton
            text={briefText}
            label="Copy Brief"
            copiedLabel="Brief Copied"
          />
        </div>
      </div>

      <label htmlFor="editable-project-brief" className="sr-only">
        Editable project brief text
      </label>
      <textarea
        id="editable-project-brief"
        rows={14}
        value={briefText}
        onChange={(event) => onChangeBrief(event.target.value)}
        className="block w-full resize-y rounded-lg border border-slate-300 bg-slate-50/40 px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-800 focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-600/15 focus:outline-none sm:text-sm"
      />
    </section>
  )
}

export default EditableBriefCard


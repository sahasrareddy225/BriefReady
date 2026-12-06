function RequestInputSection({
  requestText,
  onChangeRequest,
  onAnalyze,
  onLoadSample,
  onClear,
  isLoading,
}) {
  const charCount = requestText.length

  function handleSubmit(event) {
    event.preventDefault()
    onAnalyze()
  }

  return (
    <section
      id="request-input"
      aria-labelledby="input-section-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6"
    >
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            id="input-section-heading"
            className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl"
          >
            Analyze a Client Project Request
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Paste a raw email, chat message, or call note to extract confirmed
            scope, spot gaps, draft a project brief, and prepare follow-up
            questions.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onLoadSample}
            disabled={isLoading}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Load Sample Request
          </button>
          {charCount > 0 && (
            <button
              type="button"
              onClick={onClear}
              disabled={isLoading}
              className="rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label
            htmlFor="client-request-textarea"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Client message or project notes
          </label>
          <textarea
            id="client-request-textarea"
            name="clientRequest"
            rows={7}
            value={requestText}
            onChange={(event) => onChangeRequest(event.target.value)}
            placeholder="Build a modern website quickly..."
            disabled={isLoading}
            aria-describedby="request-character-count"
            className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
          />
        </div>

        <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <p
            id="request-character-count"
            className="text-xs font-medium text-slate-500"
          >
            {charCount.toLocaleString()}{' '}
            {charCount === 1 ? 'character' : 'characters'}
          </p>

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-2xs transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:bg-indigo-400"
          >
            {isLoading && (
              <svg
                className="h-4 w-4 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z"
                />
              </svg>
            )}
            <span>{isLoading ? 'Analyzing Request...' : 'Analyze Request'}</span>
          </button>
        </div>
      </form>
    </section>
  )
}

export default RequestInputSection


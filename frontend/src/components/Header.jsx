function Header({ hasResults }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white"
            aria-hidden="true"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="9" y1="13" x2="15" y2="13" />
              <line x1="9" y1="17" x2="13" y2="17" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-semibold tracking-tight text-slate-900">
                BriefReady
              </span>
              <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                Beta
              </span>
            </div>
            <p className="text-xs text-slate-600 sm:text-sm">
              Turn unclear requests into clear project briefs.
            </p>
          </div>
        </div>

        <nav aria-label="Primary navigation">
          <ul className="flex flex-wrap items-center gap-1 text-sm font-medium text-slate-600 sm:gap-2">
            <li>
              <a
                href="#request-input"
                className="rounded-md px-3 py-1.5 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                Request Input
              </a>
            </li>
            <li>
              <a
                href="#analysis-results"
                className="rounded-md px-3 py-1.5 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                Project Brief
              </a>
            </li>
            {hasResults && (
              <li>
                <a
                  href="#client-questions"
                  className="rounded-md px-3 py-1.5 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  Client Questions
                </a>
              </li>
            )}
          </ul>
        </nav>
      </div>
    </header>
  )
}

export default Header


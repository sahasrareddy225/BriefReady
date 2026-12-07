import CopyButton from './CopyButton.jsx'

const PRIORITY_ORDER = {
  High: 0,
  Medium: 1,
  Low: 2,
}

const PRIORITY_STYLES = {
  High: 'border-rose-200 bg-rose-50 text-rose-700',
  Medium: 'border-amber-200 bg-amber-50 text-amber-800',
  Low: 'border-slate-200 bg-slate-100 text-slate-700',
}

function formatQuestionsForCopy(questions) {
  return questions
    .map((item, index) => `${index + 1}. [${item.priority}] ${item.question}`)
    .join('\n')
}

function ClientQuestionsCard({ questions = [] }) {
  const sortedQuestions = [...questions].sort(
    (a, b) =>
      (PRIORITY_ORDER[a.priority] ?? 99) - (PRIORITY_ORDER[b.priority] ?? 99)
  )

  const formattedText = formatQuestionsForCopy(sortedQuestions)

  return (
    <section
      id="client-questions"
      aria-labelledby="client-questions-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2
            id="client-questions-heading"
            className="text-base font-semibold text-slate-900 sm:text-lg"
          >
            Prioritised Questions for the Client
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Ordered by impact on scope, timeline, and technical architecture.
          </p>
        </div>

        <CopyButton
          text={formattedText}
          label="Copy Questions"
          copiedLabel="Questions Copied"
          disabled={sortedQuestions.length === 0}
        />
      </div>

      {sortedQuestions.length === 0 ? (
        <p className="text-sm text-slate-500">
          No follow-up questions generated.
        </p>
      ) : (
        <ol className="space-y-3">
          {sortedQuestions.map((item, index) => {
            const badgeStyle =
              PRIORITY_STYLES[item.priority] ?? PRIORITY_STYLES.Low

            return (
              <li
                key={item.id ?? `question-${index}`}
                className="rounded-lg border border-slate-200 bg-slate-50/60 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-500">
                    Question {index + 1}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {typeof item.questionType === 'string' &&
                      item.questionType.trim() && (
                        <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {item.questionType.trim()}
                        </span>
                      )}
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeStyle}`}
                    >
                      {item.priority} Priority
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-sm font-medium leading-relaxed text-slate-900">
                  {item.question}
                </p>
                {item.rationale && (
                  <p className="mt-1.5 text-xs text-slate-600">
                    Why it matters: {item.rationale}
                  </p>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

export default ClientQuestionsCard


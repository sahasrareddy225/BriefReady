const ENV_BASE_URL =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_API_BASE_URL
    : undefined

const API_BASE_URL = (ENV_BASE_URL || 'http://localhost:5000').replace(
  /\/+$/,
  ''
)

const ANALYZE_ENDPOINT = `${API_BASE_URL}/api/brief/analyze`

function normalizeBriefResponse(data) {
  if (
    !data ||
    typeof data !== 'object' ||
    typeof data.projectBrief !== 'string' ||
    !data.projectBrief.trim()
  ) {
    throw new Error('Received an unexpected response format from the server.')
  }

  return {
    confirmedRequirements: Array.isArray(data.confirmedRequirements)
      ? data.confirmedRequirements
      : [],
    unclearRequirements: Array.isArray(data.unclearRequirements)
      ? data.unclearRequirements
      : [],
    missingRequirements: Array.isArray(data.missingRequirements)
      ? data.missingRequirements
      : [],
    supportingEvidence: Array.isArray(data.supportingEvidence)
      ? data.supportingEvidence
      : [],
    projectBrief: data.projectBrief,
    deliverablesChecklist: Array.isArray(data.deliverablesChecklist)
      ? data.deliverablesChecklist
          .filter((item) => typeof item?.text === 'string' && item.text.trim())
          .map((item, index) => ({
            id: item?.id || `del-${index + 1}`,
            text: item.text.trim(),
            completed: Boolean(item?.completed),
            isProposed: item?.isProposed === true,
          }))
      : [],
    clientQuestions: Array.isArray(data.clientQuestions)
      ? data.clientQuestions
          .filter(
            (item) =>
              typeof item?.question === 'string' && item.question.trim()
          )
          .map((item, index) => ({
            id: item?.id || `q-${index + 1}`,
            priority: item?.priority || 'Low',
            questionType:
              typeof item?.questionType === 'string' &&
              item.questionType.trim()
                ? item.questionType.trim()
                : undefined,
            question: item.question.trim(),
            rationale:
              typeof item?.rationale === 'string' ? item.rationale.trim() : '',
          }))
      : [],
    meta: data.meta && typeof data.meta === 'object' ? data.meta : null,
  }
}

/**
 * Sends a client project request to the BriefReady backend for Gemini analysis.
 *
 * @param {string} requestText
 */
export async function analyzeProjectRequest(requestText) {
  const trimmed = typeof requestText === 'string' ? requestText.trim() : ''

  if (!trimmed) {
    throw new Error('Please paste a client request before analyzing.')
  }

  let response
  try {
    response = await fetch(ANALYZE_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ requestText: trimmed }),
    })
  } catch {
    throw new Error(
      `Unable to connect to the BriefReady backend at ${API_BASE_URL}. Ensure the backend server is running.`
    )
  }

  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    const detailMessage = Array.isArray(payload?.details)
      ? payload.details[0]?.message
      : null
    const errorMessage =
      detailMessage ||
      payload?.message ||
      payload?.error ||
      `Request failed with status ${response.status}.`

    throw new Error(errorMessage)
  }

  return normalizeBriefResponse(payload)
}

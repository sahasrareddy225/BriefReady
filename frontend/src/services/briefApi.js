const ENV_BASE_URL =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_API_BASE_URL
    : undefined

const API_BASE_URL = (ENV_BASE_URL || 'http://localhost:5000').replace(
  /\/+$/,
  ''
)

const HEALTH_ENDPOINT = `${API_BASE_URL}/api/health`
const ANALYZE_ENDPOINT = `${API_BASE_URL}/api/brief/analyze`

const TRANSIENT_STATUS_CODES = new Set([502, 503, 504])
const FRONTEND_RETRY_DELAY_MS = 2000

/**
 * Fires a lightweight non-blocking health ping on page load so sleeping
 * backend hosts (such as Render free instances) begin waking up early.
 */
export function warmBackendHealth() {
  fetch(HEALTH_ENDPOINT, { method: 'GET' }).catch(() => {})
}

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

async function sendAnalyzeRequest(trimmedText) {
  let response
  try {
    response = await fetch(ANALYZE_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ requestText: trimmedText }),
    })
  } catch {
    const netErr = new Error(
      `Unable to connect to the BriefReady backend at ${API_BASE_URL}. Ensure the backend server is running.`
    )
    netErr.isTransient = true
    throw netErr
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

    const httpErr = new Error(errorMessage)
    httpErr.isTransient = TRANSIENT_STATUS_CODES.has(response.status)
    throw httpErr
  }

  return normalizeBriefResponse(payload)
}

/**
 * Sends a client project request to the BriefReady backend for Gemini analysis.
 * Automatically retries once on transient 502/503/504 or cold-start errors.
 *
 * @param {string} requestText
 * @param {{ onStatusChange?: (message: string) => void }} [options]
 */
export async function analyzeProjectRequest(requestText, options = {}) {
  const trimmed = typeof requestText === 'string' ? requestText.trim() : ''

  if (!trimmed) {
    throw new Error('Please paste a client request before analyzing.')
  }

  try {
    return await sendAnalyzeRequest(trimmed)
  } catch (err) {
    if (!err?.isTransient) {
      throw err
    }

    options.onStatusChange?.(
      'AI service is experiencing high demand — retrying automatically...'
    )
    await new Promise((resolve) => setTimeout(resolve, FRONTEND_RETRY_DELAY_MS))
    return await sendAnalyzeRequest(trimmed)
  }
}

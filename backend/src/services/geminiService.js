import { ApiError, GoogleGenAI } from '@google/genai'
import { z } from 'zod'

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite'

export const briefAnalysisSchema = z.object({
  confirmedRequirements: z
    .array(z.string().trim().min(1))
    .describe('Requirements explicitly stated in the client request.'),
  unclearRequirements: z
    .array(z.string().trim().min(1))
    .describe(
      'Requirements mentioned in the request that lack sufficient detail.'
    ),
  missingRequirements: z
    .array(z.string().trim().min(1))
    .describe('Important project details not provided in the request.'),
  supportingEvidence: z
    .array(
      z.object({
        phrase: z
          .string()
          .trim()
          .min(1)
          .describe(
            'Exact short verbatim phrase copied from the original request.'
          ),
        category: z
          .enum(['confirmed', 'unclear', 'missing'])
          .describe('Which requirement category this phrase supports.'),
        note: z
          .string()
          .trim()
          .min(1)
          .describe('Brief explanation of why this phrase supports the point.'),
      })
    )
    .describe(
      'Short verbatim excerpts from the original request supporting classifications.'
    ),
  projectBrief: z
    .string()
    .trim()
    .min(1)
    .describe(
      'Clear editable project brief based only on confirmed details, with any assumptions explicitly labeled as assumptions.'
    ),
  deliverablesChecklist: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        text: z.string().trim().min(1),
      })
    )
    .min(1)
    .describe('Practical project deliverables relevant to the request.'),
  clientQuestions: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        priority: z.enum(['High', 'Medium', 'Low']),
        question: z.string().trim().min(1),
        rationale: z.string().trim().min(1),
      })
    )
    .min(1)
    .describe(
      'Prioritised follow-up questions to clarify unclear and missing information.'
    ),
})

const SYSTEM_INSTRUCTION = `You are a senior software project analyst helping freelancers and small engineering teams convert vague client project requests into clear, structured project briefs.

Follow these strict rules:
1. Analyze ONLY the user's project request. Do not invent features, deadlines, budgets, or client facts.
2. confirmedRequirements: list only requirements explicitly stated in the request.
3. unclearRequirements: list items mentioned by the client that are ambiguous or lack scope/detail.
4. missingRequirements: list critical project information omitted by the client (e.g., timeline, budget, target platform, auth, hosting, content ownership, integrations).
5. supportingEvidence: provide short, exact verbatim phrases copied directly from the user's request text (no paraphrasing, no ellipses, no invented quotes).
6. projectBrief: write a clear, editable project brief grounded strictly in confirmed details. If you note any provisional scope or working assumptions, explicitly label them under an "Assumptions (To Confirm)" section rather than presenting them as facts.
7. deliverablesChecklist: provide practical, concrete deliverables tailored to the request (each with a short unique id like "del-1" and concise text).
8. clientQuestions: provide prioritised follow-up questions ("High", "Medium", "Low") with a brief rationale explaining why each answer affects scope, cost, or architecture.`

export class GeminiServiceError extends Error {
  constructor(statusCode, errorTitle, message) {
    super(message)
    this.name = 'GeminiServiceError'
    this.statusCode = statusCode
    this.errorTitle = errorTitle
  }
}

function normalizeForMatch(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function filterGroundedEvidence(evidenceItems, requestText) {
  const normalizedRequest = normalizeForMatch(requestText)
  if (!normalizedRequest) return []

  return evidenceItems.filter((item) => {
    const normalizedPhrase = normalizeForMatch(item.phrase)
    return (
      normalizedPhrase.length > 0 &&
      normalizedRequest.includes(normalizedPhrase)
    )
  })
}

function mapGeminiSdkError(err) {
  if (err instanceof GeminiServiceError) {
    return err
  }

  const status =
    err instanceof ApiError || typeof err?.status === 'number'
      ? err.status
      : undefined
  const msg = typeof err?.message === 'string' ? err.message : ''

  if (
    status === 401 ||
    status === 403 ||
    /API_KEY_INVALID|API key not valid|PERMISSION_DENIED|UNAUTHENTICATED/i.test(
      msg
    )
  ) {
    return new GeminiServiceError(
      502,
      'AI Authentication Error',
      'AI service authentication failed. Please verify the server Gemini API key configuration.'
    )
  }

  if (
    status === 429 ||
    /RESOURCE_EXHAUSTED|rate limit|quota/i.test(msg)
  ) {
    return new GeminiServiceError(
      429,
      'Rate Limit Exceeded',
      'AI service rate limit or quota exceeded. Please wait a moment and try again.'
    )
  }

  if (status === 404 || /NOT_FOUND|not found for API version/i.test(msg)) {
    return new GeminiServiceError(
      503,
      'Model Unavailable',
      'The configured Gemini model is unavailable or not supported.'
    )
  }

  if (
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    /UNAVAILABLE|DEADLINE_EXCEEDED|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|fetch failed/i.test(
      msg
    )
  ) {
    return new GeminiServiceError(
      503,
      'Service Unavailable',
      'AI service is currently unavailable. Please try again shortly.'
    )
  }

  return new GeminiServiceError(
    502,
    'AI Service Error',
    'Unable to complete analysis with the AI service.'
  )
}

export async function analyzeRequestWithGemini(requestText) {
  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (!apiKey) {
    throw new GeminiServiceError(
      503,
      'Configuration Error',
      'AI service is not configured. Missing GEMINI_API_KEY on the server.'
    )
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL
  const ai = new GoogleGenAI({ apiKey })

  const { $schema: _schemaDraft, ...responseJsonSchema } =
    z.toJSONSchema(briefAnalysisSchema)

  let response
  try {
    response = await ai.models.generateContent({
      model,
      contents: `Analyze the following client project request and return the structured JSON response:\n\n"""\n${requestText}\n"""`,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseJsonSchema,
        temperature: 0.2,
      },
    })
  } catch (err) {
    throw mapGeminiSdkError(err)
  }

  const rawText = response?.text?.trim()
  if (!rawText) {
    throw new GeminiServiceError(
      502,
      'Invalid AI Response',
      'The AI service returned an empty response.'
    )
  }

  let parsedJson
  try {
    parsedJson = JSON.parse(rawText)
  } catch {
    throw new GeminiServiceError(
      502,
      'Invalid AI Response',
      'The AI service returned malformed JSON.'
    )
  }

  const validated = briefAnalysisSchema.safeParse(parsedJson)
  if (!validated.success) {
    throw new GeminiServiceError(
      502,
      'Invalid AI Response',
      'The AI service returned an incomplete or invalid structure.'
    )
  }

  const groundedEvidence = filterGroundedEvidence(
    validated.data.supportingEvidence,
    requestText
  )

  if (
    validated.data.supportingEvidence.length > 0 &&
    groundedEvidence.length === 0
  ) {
    throw new GeminiServiceError(
      502,
      'Invalid AI Response',
      'The AI service returned supporting evidence that could not be matched to the original request.'
    )
  }

  return {
    analysis: {
      ...validated.data,
      supportingEvidence: groundedEvidence,
    },
    model,
  }
}


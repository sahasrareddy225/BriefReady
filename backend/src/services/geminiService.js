import { ApiError, GoogleGenAI } from '@google/genai'
import { z } from 'zod'

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite'
const PRIMARY_TIMEOUT_MS = 18000
const FALLBACK_WAVE_TIMEOUT_MS = 9500
const TOTAL_RETRY_BUDGET_MS = 24000

const GENERIC_PLACEHOLDER_PATTERN =
  /^(deliverable|item|task|step|feature|module|phase|milestone|requirement|question|tbd|n\/a|none|placeholder)\s*#?\d*$/i

const nonPlaceholderText = (minLen = 3) =>
  z
    .string()
    .trim()
    .min(minLen)
    .refine((val) => !GENERIC_PLACEHOLDER_PATTERN.test(val), {
      message: 'Generic placeholder text is not allowed.',
    })

/**
 * Schema sent to Gemini structured output so the model populates every brief
 * section explicitly instead of leaving projectBrief empty or generic.
 */
export const geminiOutputSchema = z.object({
  confirmedRequirements: z
    .array(nonPlaceholderText(4))
    .describe(
      'Requirements explicitly stated or directly implied in the original request. Include a feature here even if its implementation details are unclear.'
    ),
  unclearRequirements: z
    .array(nonPlaceholderText(4))
    .describe(
      'Ambiguous details or implementation choices related to requested features that need clarification. Do not repeat items verbatim from confirmedRequirements.'
    ),
  missingRequirements: z
    .array(nonPlaceholderText(4))
    .describe(
      'Important domain-specific and project details absent from the request that must be gathered before implementation. Never list explicitly requested features as missing.'
    ),
  supportingEvidence: z
    .array(
      z.object({
        phrase: z
          .string()
          .trim()
          .min(2)
          .describe(
            'Exact short verbatim excerpt copied directly from the original request. Use each phrase in only one category with no overlapping excerpts.'
          ),
        category: z
          .enum(['confirmed', 'unclear', 'missing'])
          .describe(
            'Single classification category this excerpt supports (confirmed, unclear, or missing).'
          ),
        note: z
          .string()
          .trim()
          .min(8)
          .describe(
            'Concise explanation of why this excerpt supports the assigned classification.'
          ),
      })
    )
    .min(1)
    .describe(
      'Unique verbatim excerpts from the original request, each assigned to only one classification without duplicate or overlapping phrases.'
    ),
  projectBriefSections: z.object({
    projectOverview: z
      .string()
      .trim()
      .min(25)
      .describe(
        'Concise 2-3 sentence description of the requested system, application, or website based strictly on the client request.'
      ),
    confirmedScope: z
      .array(nonPlaceholderText(4))
      .min(1)
      .describe(
        'Confirmed features and functionality explicitly requested by the client.'
      ),
    areasRequiringClarification: z
      .array(nonPlaceholderText(4))
      .describe(
        'Requested features or implementation details that require confirmation before build.'
      ),
    assumptionsAndScopeBoundaries: z
      .array(nonPlaceholderText(6))
      .min(1)
      .describe(
        'Explicit working assumptions and scope boundaries. Explicitly state where missing information requires client confirmation rather than inventing facts.'
      ),
    outstandingDecisions: z
      .array(nonPlaceholderText(6))
      .min(1)
      .describe(
        'Key decisions and inputs that must be obtained from the client before development begins.'
      ),
  }),
  deliverablesChecklist: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        text: nonPlaceholderText(8).describe(
          'Concrete, concise, actionable deliverable tailored to the request (never generic like "Deliverable 1").'
        ),
        isProposed: z
          .boolean()
          .describe(
            'False if directly tied to confirmed scope; true if optional or proposed supporting work not explicitly requested.'
          ),
      })
    )
    .min(4)
    .max(7)
    .describe(
      '4 to 7 practical deliverables tailored to the specific project request.'
    ),
  clientQuestions: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        priority: z.enum(['High', 'Medium', 'Low']),
        questionType: z.enum(['Project Scope', 'Technical Implementation']),
        question: nonPlaceholderText(10).describe(
          'Clear question addressing an unclear or missing detail not already answered in the request.'
        ),
        rationale: nonPlaceholderText(10).describe(
          'Short explanation of why the answer matters for functionality, scope, architecture, security, or timeline/budget.'
        ),
      })
    )
    .min(4)
    .max(7)
    .describe(
      '4 to 7 prioritised follow-up questions tailored to the domain and gaps in the request.'
    ),
})

/**
 * Public API response schema validated after formatting and semantic checks.
 */
export const briefAnalysisSchema = z.object({
  confirmedRequirements: z.array(nonPlaceholderText(4)),
  unclearRequirements: z.array(nonPlaceholderText(4)),
  missingRequirements: z.array(nonPlaceholderText(4)),
  supportingEvidence: z
    .array(
      z.object({
        phrase: z.string().trim().min(2),
        category: z.enum(['confirmed', 'unclear', 'missing']),
        note: z.string().trim().min(8),
      })
    )
    .min(1),
  projectBrief: z
    .string()
    .trim()
    .min(60)
    .refine((val) => !GENERIC_PLACEHOLDER_PATTERN.test(val), {
      message: 'Project brief cannot be a generic placeholder.',
    }),
  deliverablesChecklist: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        text: nonPlaceholderText(8),
        isProposed: z.boolean(),
      })
    )
    .min(3)
    .max(7),
  clientQuestions: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        priority: z.enum(['High', 'Medium', 'Low']),
        questionType: z.enum(['Project Scope', 'Technical Implementation']),
        question: nonPlaceholderText(10),
        rationale: nonPlaceholderText(10),
      })
    )
    .min(3)
    .max(7),
})

const SYSTEM_INSTRUCTION = `You are a senior software project analyst and solutions architect helping freelancers and small engineering teams convert vague client requests into accurate, actionable project briefs.

Follow these strict rules:
1. GROUNDING & HONESTY:
   - Analyze ONLY what the client actually wrote. Never invent features, timelines, budgets, or client facts.
   - Where information is absent, explicitly state that client confirmation is required rather than guessing an answer.

2. REQUIREMENT CLASSIFICATION (THREE DISTINCT CATEGORIES):
   - confirmedRequirements: ONLY functionality explicitly stated or directly implied in the original request. A feature belongs here even when its implementation details are unclear (e.g., "Attendance management" is Confirmed even if how attendance is recorded is unclear).
   - unclearRequirements: Details, workflows, or implementation options relating to confirmed features that are insufficiently specified (e.g., "Manual or automated attendance entry?", "Exact booking workflow and calendar sync scope"). NEVER duplicate a confirmed requirement verbatim here.
   - missingRequirements: Important project information and domain-specific gaps absent from the request. NEVER classify an explicitly requested feature as Missing. Avoid repeating the exact same generic checklist for every project; prioritize domain-relevant gaps based on the project type:
     * E-commerce: product catalogue size/variants, inventory/stock tracking, payment gateways, shipping/delivery zones, returns/cancellations.
     * Healthcare / appointment booking: user roles (patient, doctor, admin), scheduling rules, rescheduling/cancellations, reminders/notifications, payment/privacy needs.
     * Education / school management: student/teacher/admin/parent roles, attendance workflows, grading/assessment rules, family communication channels, data migration & student privacy.
     * Food delivery: restaurant onboarding, menu/availability updates, delivery staffing & service areas, payment & cancellation workflows.
     * Customer support chatbot: knowledge base sources, supported topics/languages, human escalation & team routing, operating hours, response-time expectations, customer data privacy.
     * Inventory management: product/SKU catalogue, stock alert thresholds, update frequency, warehouse/location coverage, purchasing & sales integrations.
     * Consultancy / portfolio / event / learning platforms: tailor gaps to that domain (e.g., registration & ticketing rules, course structure & progress tracking, lead-capture/booking flow, content ownership).

3. SUPPORTING EVIDENCE:
   - Provide short, EXACT verbatim substrings copied from the user's request text (no paraphrasing, no ellipses, no invented quotes).
   - Assign each phrase to ONLY ONE category (confirmed, unclear, or missing).
   - NEVER reuse the same phrase or overlapping substrings across multiple categories.
   - Explain clearly in "note" why the excerpt supports that specific classification.

4. STRUCTURED PROJECT BRIEF (projectBriefSections):
   - projectOverview: concise 2-3 sentence summary of the requested system, app, or website.
   - confirmedScope: explicitly requested features only.
   - areasRequiringClarification: features or implementation details needing confirmation.
   - assumptionsAndScopeBoundaries: clearly labeled working assumptions and scope boundaries (never presented as confirmed facts).
   - outstandingDecisions: important decisions/inputs needed from the client before development starts.

5. DELIVERABLES CHECKLIST (4 to 7 items):
   - Concrete, practical, request-specific deliverables (e.g., "Product catalogue and product detail pages", "Student record management", "Website chatbot interface").
   - NEVER output generic placeholders like "Deliverable 1" or "Item 1".
   - Set isProposed=false for deliverables directly required by confirmed scope; set isProposed=true for optional or proposed supporting work not explicitly requested.

6. PRIORITISED CLIENT QUESTIONS (4 to 7 items):
   - Prioritize by impact on core functionality, project scope, technical architecture, security/integrations, and timeline/budget.
   - Set questionType to "Project Scope" or "Technical Implementation".
   - Do NOT ask questions whose answers are already explicitly provided in the original request.
   - Avoid generic filler when specific domain questions are more valuable.`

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

function deduplicateStrings(items) {
  const seen = new Set()
  const result = []

  for (const item of items) {
    const trimmed = item.trim()
    const key = normalizeForMatch(trimmed)
    if (!key || seen.has(key)) continue
    seen.add(key)
    result.push(trimmed)
  }

  return result
}

/**
 * Ensures requirements are not duplicated verbatim across Confirmed, Unclear,
 * and Missing categories.
 */
function reconcileRequirementCategories(data) {
  const confirmed = deduplicateStrings(data.confirmedRequirements)
  const confirmedSet = new Set(confirmed.map(normalizeForMatch))

  const unclear = deduplicateStrings(data.unclearRequirements).filter(
    (item) => !confirmedSet.has(normalizeForMatch(item))
  )
  const unclearSet = new Set(unclear.map(normalizeForMatch))

  const missing = deduplicateStrings(data.missingRequirements).filter((item) => {
    const key = normalizeForMatch(item)
    return !confirmedSet.has(key) && !unclearSet.has(key)
  })

  return { confirmed, unclear, missing }
}

/**
 * Keeps only verbatim substrings grounded in requestText, ensures each excerpt
 * maps to a single category, and removes duplicate or overlapping excerpts.
 */
function validateAndFilterEvidence(evidenceItems, requestText) {
  const normalizedRequest = normalizeForMatch(requestText)
  if (!normalizedRequest) return []

  const accepted = []
  const seenNormalized = []

  for (const item of evidenceItems) {
    const normPhrase = normalizeForMatch(item.phrase)
    if (!normPhrase || !normalizedRequest.includes(normPhrase)) {
      continue
    }

    const overlapsExisting = seenNormalized.some(
      (existing) =>
        existing === normPhrase ||
        existing.includes(normPhrase) ||
        normPhrase.includes(existing)
    )
    if (overlapsExisting) {
      continue
    }

    seenNormalized.push(normPhrase)
    accepted.push({
      phrase: item.phrase.trim(),
      category: item.category,
      note: item.note.trim(),
    })
  }

  return accepted
}

function formatBulletList(items, fallbackLine) {
  if (!items || items.length === 0) {
    return `- ${fallbackLine}`
  }
  return items.map((item) => `- ${item}`).join('\n')
}

function formatProjectBrief(sections) {
  return [
    '### Project Overview',
    sections.projectOverview.trim(),
    '',
    '### Confirmed Scope',
    formatBulletList(
      sections.confirmedScope,
      'No confirmed scope items were explicitly stated.'
    ),
    '',
    '### Areas Requiring Clarification',
    formatBulletList(
      sections.areasRequiringClarification,
      'No ambiguous feature details flagged; confirm operational edge cases before kickoff.'
    ),
    '',
    '### Assumptions and Scope Boundaries',
    formatBulletList(
      sections.assumptionsAndScopeBoundaries,
      'All unstated scope details require client confirmation prior to development.'
    ),
    '',
    '### Outstanding Decisions',
    formatBulletList(
      sections.outstandingDecisions,
      'Confirm timeline, budget, and delivery priorities with the client.'
    ),
  ].join('\n')
}

function sanitizeDeliverables(items) {
  const seen = new Set()
  const cleaned = []

  for (const item of items) {
    const text = item.text.trim()
    const key = normalizeForMatch(text)
    if (!key || GENERIC_PLACEHOLDER_PATTERN.test(text) || seen.has(key)) {
      continue
    }
    seen.add(key)
    cleaned.push({
      id: item.id.trim() || `del-${cleaned.length + 1}`,
      text,
      isProposed: Boolean(item.isProposed),
    })
  }

  return cleaned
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

  if (status === 429 || /RESOURCE_EXHAUSTED|rate limit|quota/i.test(msg)) {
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
    err?.name === 'TimeoutError' ||
    err?.name === 'AbortError' ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    /UNAVAILABLE|DEADLINE_EXCEEDED|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|fetch failed|timed out|aborted/i.test(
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

async function callGeminiModel(
  ai,
  model,
  requestText,
  responseJsonSchema,
  signal
) {
  const response = await ai.models.generateContent({
    model,
    contents: `Analyze the following client project request and return the structured JSON response:\n\n"""\n${requestText}\n"""`,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      responseJsonSchema,
      temperature: 0.2,
      abortSignal: signal,
    },
  })
  return { response, modelUsed: model }
}

async function raceModels(
  ai,
  models,
  requestText,
  responseJsonSchema,
  timeoutMs
) {
  const controller = new AbortController()
  const timeoutId = setTimeout(
    () => controller.abort(new Error('Fallback wave timed out')),
    timeoutMs
  )

  try {
    const result = await Promise.any(
      models.map(async (model) => {
        try {
          return await callGeminiModel(
            ai,
            model,
            requestText,
            responseJsonSchema,
            controller.signal
          )
        } catch (err) {
          throw mapGeminiSdkError(err)
        }
      })
    )
    controller.abort()
    return result
  } catch (aggregateErr) {
    const errors =
      aggregateErr && Array.isArray(aggregateErr.errors)
        ? aggregateErr.errors
        : []
    const authErr = errors.find(
      (e) =>
        e instanceof GeminiServiceError &&
        e.statusCode === 502 &&
        e.errorTitle === 'AI Authentication Error'
    )
    if (authErr) throw authErr
    throw errors[0] || new GeminiServiceError(
      503,
      'Service Unavailable',
      'AI service is currently unavailable. Please try again shortly.'
    )
  } finally {
    clearTimeout(timeoutId)
  }
}

async function generateBriefWithFallback(
  ai,
  primaryModel,
  requestText,
  responseJsonSchema
) {
  const startTime = Date.now()
  let primaryError = null

  try {
    return await callGeminiModel(
      ai,
      primaryModel,
      requestText,
      responseJsonSchema,
      AbortSignal.timeout(PRIMARY_TIMEOUT_MS)
    )
  } catch (err) {
    primaryError = mapGeminiSdkError(err)

    if (
      primaryError.statusCode === 502 &&
      primaryError.errorTitle === 'AI Authentication Error'
    ) {
      throw primaryError
    }

    const canTryFallback =
      primaryError.statusCode === 503 || primaryError.statusCode === 429
    if (!canTryFallback) {
      throw primaryError
    }
  }

  // Wave 2: brief pause if primary failed quickly, then race two distinct flash models.
  if (Date.now() - startTime < 5000) {
    await new Promise((resolve) => setTimeout(resolve, 800))
  }

  const wave2Models = ['gemini-3.1-flash-lite', 'gemini-3.6-flash'].filter(
    (m) => m !== primaryModel
  )
  let lastError = primaryError

  if (wave2Models.length > 0 && Date.now() - startTime < TOTAL_RETRY_BUDGET_MS) {
    try {
      return await raceModels(
        ai,
        wave2Models,
        requestText,
        responseJsonSchema,
        FALLBACK_WAVE_TIMEOUT_MS
      )
    } catch (err) {
      lastError = err
      if (
        err instanceof GeminiServiceError &&
        err.statusCode === 502 &&
        err.errorTitle === 'AI Authentication Error'
      ) {
        throw err
      }
    }
  }

  // Wave 3: final staggered retry with primary + secondary flash model if time remains.
  if (Date.now() - startTime < TOTAL_RETRY_BUDGET_MS - 4000) {
    await new Promise((resolve) => setTimeout(resolve, 1200))
    const wave3Models = [...new Set([primaryModel, 'gemini-3.7-flash'])]
    try {
      return await raceModels(
        ai,
        wave3Models,
        requestText,
        responseJsonSchema,
        FALLBACK_WAVE_TIMEOUT_MS
      )
    } catch (err) {
      lastError = err
    }
  }

  throw lastError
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

  const primaryModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL
  const ai = new GoogleGenAI({ apiKey })

  const { $schema: _schemaDraft, ...responseJsonSchema } =
    z.toJSONSchema(geminiOutputSchema)

  const { response, modelUsed } = await generateBriefWithFallback(
    ai,
    primaryModel,
    requestText,
    responseJsonSchema
  )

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

  const validatedRaw = geminiOutputSchema.safeParse(parsedJson)
  if (!validatedRaw.success) {
    throw new GeminiServiceError(
      502,
      'Invalid AI Response',
      'The AI service returned an incomplete or invalid structure.'
    )
  }

  const { confirmed, unclear, missing } = reconcileRequirementCategories(
    validatedRaw.data
  )

  const groundedEvidence = validateAndFilterEvidence(
    validatedRaw.data.supportingEvidence,
    requestText
  )

  if (groundedEvidence.length === 0) {
    throw new GeminiServiceError(
      502,
      'Invalid AI Response',
      'The AI service returned supporting evidence that could not be matched to the original request.'
    )
  }

  const formattedBrief = formatProjectBrief(
    validatedRaw.data.projectBriefSections
  )
  const sanitizedDeliverables = sanitizeDeliverables(
    validatedRaw.data.deliverablesChecklist
  )

  const finalPayload = {
    confirmedRequirements: confirmed,
    unclearRequirements: unclear,
    missingRequirements: missing,
    supportingEvidence: groundedEvidence,
    projectBrief: formattedBrief,
    deliverablesChecklist: sanitizedDeliverables,
    clientQuestions: validatedRaw.data.clientQuestions.map((q, index) => ({
      id: q.id.trim() || `q-${index + 1}`,
      priority: q.priority,
      questionType: q.questionType,
      question: q.question.trim(),
      rationale: q.rationale.trim(),
    })),
  }

  const validatedFinal = briefAnalysisSchema.safeParse(finalPayload)
  if (!validatedFinal.success) {
    throw new GeminiServiceError(
      502,
      'Invalid AI Response',
      'The AI service returned an incomplete or invalid brief.'
    )
  }

  return {
    analysis: validatedFinal.data,
    model: modelUsed,
  }
}

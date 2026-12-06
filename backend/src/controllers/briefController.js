import { z } from 'zod'
import { analyzeRequestWithGemini } from '../services/geminiService.js'

const MAX_REQUEST_LENGTH = 10000

const analyzeBriefSchema = z.object({
  requestText: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? 'requestText is required.'
          : 'requestText must be a string.',
    })
    .trim()
    .min(1, { message: 'requestText must be a non-empty string.' })
    .max(MAX_REQUEST_LENGTH, {
      message: `requestText must not exceed ${MAX_REQUEST_LENGTH} characters.`,
    }),
})

export async function analyzeBrief(req, res, next) {
  const parsed = analyzeBriefSchema.safeParse(req.body ?? {})

  if (!parsed.success) {
    return res.status(400).json({
      error: 'Validation failed',
      message: 'Invalid request payload.',
      details: parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      })),
    })
  }

  try {
    const { analysis, model } = await analyzeRequestWithGemini(
      parsed.data.requestText
    )

    return res.status(200).json({
      ...analysis,
      meta: {
        aiIntegrated: true,
        model,
        timestamp: new Date().toISOString(),
      },
    })
  } catch (err) {
    return next(err)
  }
}

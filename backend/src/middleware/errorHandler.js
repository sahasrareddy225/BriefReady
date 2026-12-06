export function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.originalUrl} does not exist.`,
  })
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Invalid JSON',
      message: 'Request body contains malformed JSON.',
    })
  }

  const statusCode =
    typeof err?.statusCode === 'number'
      ? err.statusCode
      : typeof err?.status === 'number'
        ? err.status
        : 500

  const isServerError = statusCode >= 500

  if (isServerError) {
    console.error(
      `[Server Error ${statusCode}]`,
      err?.errorTitle || err?.name || 'Error'
    )
  }

  const errorTitle =
    typeof err?.errorTitle === 'string' && err.errorTitle.trim()
      ? err.errorTitle
      : isServerError
        ? 'Internal Server Error'
        : 'Request Error'

  const message =
    typeof err?.errorTitle === 'string' && typeof err?.message === 'string'
      ? err.message
      : isServerError
        ? 'An unexpected server error occurred.'
        : err?.message || 'Unable to process request.'

  return res.status(statusCode).json({
    error: errorTitle,
    message,
  })
}

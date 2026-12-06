import cors from 'cors'
import express from 'express'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import briefRoutes from './routes/briefRoutes.js'

const app = express()

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests without an Origin header (e.g., curl, server-to-server)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true)
      }
      const corsError = new Error('Origin not allowed by CORS policy.')
      corsError.statusCode = 403
      return callback(corsError)
    },
  })
)

app.use(express.json({ limit: '100kb' }))

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'briefready-backend',
    timestamp: new Date().toISOString(),
  })
})

app.use('/api/brief', briefRoutes)

app.use(notFoundHandler)
app.use(errorHandler)

export default app


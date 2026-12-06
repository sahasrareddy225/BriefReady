import { Router } from 'express'
import { analyzeBrief } from '../controllers/briefController.js'

const router = Router()

router.post('/analyze', analyzeBrief)

export default router


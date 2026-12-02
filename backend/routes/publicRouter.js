import express from 'express'
import rateLimit from '../middleware/rateLimit.js'
import { getSharedDocument, getSharedPDF } from '../controller/publicShare.js'
import { getAccountantData } from '../controller/accountant.js'

const publicRouter = express.Router()

// PDF generation launches a browser, so it gets a much tighter limit
publicRouter.get("/doc/:token", rateLimit({ max: 60 }), getSharedDocument);
// the accountant's read-only view (big response, so a tight limit)
publicRouter.get("/accountant/:token", rateLimit({ max: 20 }), getAccountantData);
publicRouter.get("/doc/:token/pdf", rateLimit({ max: 10 }), getSharedPDF);

export default publicRouter;

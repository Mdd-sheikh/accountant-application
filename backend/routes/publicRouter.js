import express from 'express'
import rateLimit from '../middleware/rateLimit.js'
import { getSharedDocument, getSharedPDF } from '../controller/publicShare.js'

const publicRouter = express.Router()

// PDF generation launches a browser, so it gets a much tighter limit
publicRouter.get("/doc/:token", rateLimit({ max: 60 }), getSharedDocument);
publicRouter.get("/doc/:token/pdf", rateLimit({ max: 10 }), getSharedPDF);

export default publicRouter;

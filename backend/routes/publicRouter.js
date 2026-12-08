import express from 'express'
import rateLimit from '../middleware/rateLimit.js'
import { getSharedDocument, getSharedPDF } from '../controller/publicShare.js'
import { getAccountantData } from '../controller/accountant.js'
import { unsubscribe } from '../controller/adminWinback.js'
import { publicListPosts, publicGetPost, publicAnnouncement, publicSpeak } from '../controller/blog.js'

const publicRouter = express.Router()

// PDF generation launches a browser, so it gets a much tighter limit
publicRouter.get("/doc/:token", rateLimit({ max: 60 }), getSharedDocument);
// the blog and the site announcement
publicRouter.get("/blog", rateLimit({ max: 120 }), publicListPosts);
publicRouter.get("/blog/:slug", rateLimit({ max: 120 }), publicGetPost);
publicRouter.post("/blog/:slug/speak", rateLimit({ max: 40 }), publicSpeak);
publicRouter.get("/unsubscribe/:token", rateLimit({ max: 30 }), unsubscribe);
publicRouter.get("/announcement", rateLimit({ max: 120 }), publicAnnouncement);

// the accountant's read-only view (big response, so a tight limit)
publicRouter.get("/accountant/:token", rateLimit({ max: 20 }), getAccountantData);
publicRouter.get("/doc/:token/pdf", rateLimit({ max: 10 }), getSharedPDF);

export default publicRouter;

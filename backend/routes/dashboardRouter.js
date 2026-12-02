import express from 'express'
import auth from '../middleware/auth.js'
import { getDashboardSummary } from '../controller/dashboard.js'
import { getDigest, setDigest } from '../controller/digest.js'

const dashboardRouter = express.Router()

dashboardRouter.get("/summary", auth, getDashboardSummary);
dashboardRouter.get("/digest", auth, getDigest);
dashboardRouter.put("/digest", auth, setDigest);

export default dashboardRouter;

import express from 'express'
import auth from '../middleware/auth.js'
import { getDashboardSummary } from '../controller/dashboard.js'

const dashboardRouter = express.Router()

dashboardRouter.get("/summary", auth, getDashboardSummary);

export default dashboardRouter;

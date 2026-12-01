import express from 'express'
import auth, { requireRole } from '../middleware/auth.js'
import { listActivity } from '../controller/activity.js'

const activityRouter = express.Router()

// the history of changes is for the owner and admins
activityRouter.get("/list", auth, requireRole("owner", "admin"), listActivity);

export default activityRouter;

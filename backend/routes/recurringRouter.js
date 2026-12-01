import express from 'express'
import auth from '../middleware/auth.js'
import { listRecurring, toggleRecurring, runNow, updateRecurring, deleteRecurring } from '../controller/recurring.js'

const recurringRouter = express.Router()

recurringRouter.get("/list", auth, listRecurring);
recurringRouter.patch("/toggle/:id", auth, toggleRecurring);
recurringRouter.post("/run/:id", auth, runNow);
recurringRouter.put("/update/:id", auth, updateRecurring);
recurringRouter.delete("/delete/:id", auth, deleteRecurring);

export default recurringRouter;

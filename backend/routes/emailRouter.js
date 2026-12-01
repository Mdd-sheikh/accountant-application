import express from 'express'
import auth from '../middleware/auth.js'
import { emailStatus, sendEmail } from '../controller/email.js'

const emailRouter = express.Router()

emailRouter.get("/status", auth, emailStatus);
emailRouter.post("/send", auth, sendEmail);

export default emailRouter;

import express from 'express'
import DbConeection from './config/db.js'
import cors from 'cors'
import router from './routes/UserRoute.js'
import dotenv from 'dotenv'
import customerRouter from './routes/customerRouter.js'
import itemrouter from './routes/item.js'
import Gstrouter from './routes/gstfetchRoute.js'
import SignatureRouter from './routes/signatureRouter.js'
import companyRouter from './routes/company.js'
import Invoicerouter from './routes/invoiceRouter.js'
import dashboardRouter from './routes/dashboardRouter.js'
import documentRouter from './routes/documentRouter.js'
import expenseRouter from './routes/expenseRouter.js'
import publicRouter from './routes/publicRouter.js'
import purchaseRouter from './routes/purchaseRouter.js'
import recurringRouter from './routes/recurringRouter.js'
import emailRouter from './routes/emailRouter.js'
import complianceRouter from './routes/complianceRouter.js'
import teamRouter from './routes/teamRouter.js'
import { startScheduler } from './utils/scheduler.js'
import billingRouter from './routes/billingRouter.js'
import activityRouter from './routes/activityRouter.js'
import smartRouter from './routes/smartRouter.js'
import activityLogger from './middleware/activity.js'
import adminRouter from './routes/adminRouter.js'
import partnerRouter from './routes/partnerRouter.js'
import { startSettingsRefresh } from './utils/settings.js'

dotenv.config()

const app = express()
const port = (process.env.PORT || 5000)

app.use(cors())
// the raw body is kept so Razorpay webhook signatures can be checked
app.use(express.json({ verify: (req, _res, buf) => { req.rawBody = buf; } }))
app.use(express.urlencoded({ extended: true }));  

// automatic create folder for store images


// api endpoint

app.use("/api", activityLogger)      // records who changed what (reads the response, never blocks it)
app.use("/api/user", router)
app.use("/api/customer", customerRouter);
app.use("/api/items", itemrouter);
app.use("/api/gst", Gstrouter);
app.use("/api/customer", SignatureRouter);
app.use("/api/company",companyRouter)
app.use("/api/invoice",Invoicerouter)
app.use("/api/dashboard", dashboardRouter)
app.use("/api/documents", documentRouter)
app.use("/api/expenses", expenseRouter)
app.use("/api/public", publicRouter)   // no login: share links
app.use("/api/purchases", purchaseRouter)
app.use("/api/recurring", recurringRouter)
app.use("/api/email", emailRouter)
app.use("/api/compliance", complianceRouter)
app.use("/api/team", teamRouter)
app.use("/api/billing", billingRouter)
app.use("/api/activity", activityRouter)
app.use("/api/smart", smartRouter)
app.use("/api/partner", partnerRouter)   // referral partners: their own login (see middleware/partnerAuth.js)
app.use("/api/admin", adminRouter)   // super admin only (its own login, see middleware/adminAuth.js)


// mongo db cnnection
DbConeection().then(() => startSettingsRefresh())


app.get("/", (req, res) => {
    res.send("server is running");
})

app.listen(port, () => {
    startScheduler()
    console.log(`server is running http://localhost:${port}`);

}) 
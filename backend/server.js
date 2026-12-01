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

dotenv.config()

const app = express()
const port = (process.env.PORT || 5000)

app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }));  

// automatic create folder for store images


// api endpoint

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


// mongo db cnnection
DbConeection()


app.get("/", (req, res) => {
    res.send("server is running");
})

app.listen(port, () => {
    startScheduler()
    console.log(`server is running http://localhost:${port}`);

}) 
import express from 'express'
import auth from '../middleware/auth.js'
import { einvoiceJSON, ewayBillJSON } from '../controller/compliance.js'

const complianceRouter = express.Router()

// the e-way bill file needs transport details, so it is a POST that only reads data
complianceRouter.get("/einvoice/:id", auth, einvoiceJSON);
complianceRouter.post("/eway/:id", auth, ewayBillJSON);

export default complianceRouter;

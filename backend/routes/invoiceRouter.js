import express from 'express'
import auth from '../middleware/auth.js'
import {
    Findinvoice,
    generateInvoiceNumber,
    getInvoicePDF,
    createInvoice,
    getInvoiceById,
    recordPayment,
    cancelInvoice,
    createShareLink,
    revokeShareLink,
    getFollowups
} from '../controller/invoice.js';
import { matchStatement, applyStatement } from '../controller/reconcile.js';
import { counterSummary, counterPopular } from '../controller/counter.js';


const Invoicerouter = express.Router()
Invoicerouter.post("/create", auth, createInvoice);
Invoicerouter.get("/get", auth, generateInvoiceNumber)
Invoicerouter.get("/get/invoicepdf/:id", auth, getInvoicePDF)
Invoicerouter.get("/getinvoice", auth, Findinvoice);

// counter billing: the day report and the items that sell the most
Invoicerouter.get("/counter/summary", auth, counterSummary);
Invoicerouter.get("/counter/popular", auth, counterPopular);

// payment tracking
Invoicerouter.get("/followups", auth, getFollowups);
Invoicerouter.post("/reconcile/match", auth, matchStatement);
Invoicerouter.post("/reconcile/apply", auth, applyStatement);
Invoicerouter.get("/details/:id", auth, getInvoiceById);
Invoicerouter.post("/payment/:id", auth, recordPayment);
Invoicerouter.patch("/cancel/:id", auth, cancelInvoice);

// public share link
Invoicerouter.post("/share/:id", auth, createShareLink);
Invoicerouter.delete("/share/:id", auth, revokeShareLink);


export default Invoicerouter;

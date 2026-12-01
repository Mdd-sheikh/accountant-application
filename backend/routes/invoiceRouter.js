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
    revokeShareLink
} from '../controller/invoice.js';


const Invoicerouter = express.Router()
Invoicerouter.post("/create", auth, createInvoice);
Invoicerouter.get("/get", auth, generateInvoiceNumber)
Invoicerouter.get("/get/invoicepdf/:id", auth, getInvoicePDF)
Invoicerouter.get("/getinvoice", auth, Findinvoice);

// payment tracking
Invoicerouter.get("/details/:id", auth, getInvoiceById);
Invoicerouter.post("/payment/:id", auth, recordPayment);
Invoicerouter.patch("/cancel/:id", auth, cancelInvoice);

// public share link
Invoicerouter.post("/share/:id", auth, createShareLink);
Invoicerouter.delete("/share/:id", auth, revokeShareLink);


export default Invoicerouter;

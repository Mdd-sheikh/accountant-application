import express from 'express'
import auth from '../middleware/auth.js'
import {
    createPurchase, listPurchases, getPurchase, recordPurchasePayment, cancelPurchase, previewPurchaseNumber
} from '../controller/purchase.js'

const purchaseRouter = express.Router()

purchaseRouter.get("/list", auth, listPurchases);
purchaseRouter.get("/number", auth, previewPurchaseNumber);
purchaseRouter.post("/create", auth, createPurchase);
purchaseRouter.get("/get/:id", auth, getPurchase);
purchaseRouter.post("/payment/:id", auth, recordPurchasePayment);
purchaseRouter.patch("/cancel/:id", auth, cancelPurchase);

export default purchaseRouter;

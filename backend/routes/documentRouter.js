import express from 'express'
import auth from '../middleware/auth.js'
import {
    createDocument, listDocuments, previewNumber, getDocument, updateDocument,
    updateStatus, deleteDocument, convertDocument, getDocumentPDF,
    createShareLink, revokeShareLink
} from '../controller/document.js'

const documentRouter = express.Router()

documentRouter.get("/list", auth, listDocuments);               // ?type=quotation
documentRouter.get("/number", auth, previewNumber);             // ?type=quotation
documentRouter.post("/create", auth, createDocument);
documentRouter.get("/get/:id", auth, getDocument);
documentRouter.put("/update/:id", auth, updateDocument);
documentRouter.patch("/status/:id", auth, updateStatus);
documentRouter.delete("/delete/:id", auth, deleteDocument);
documentRouter.post("/convert/:id", auth, convertDocument);
documentRouter.get("/pdf/:id", auth, getDocumentPDF);
documentRouter.post("/share/:id", auth, createShareLink);
documentRouter.delete("/share/:id", auth, revokeShareLink);

export default documentRouter;

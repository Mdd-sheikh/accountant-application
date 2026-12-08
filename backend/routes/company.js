import express from 'express'
import { CtreateCompany, GetCompanyData, updateCompanydata, deleteCompany, addBankAccount, updateBankAccount, deleteBankAccount } from '../controller/company.js'
import cloudinary from '../config/cloudary.js'
import { CloudinaryStorage } from 'multer-storage-cloudinary'
import multer from 'multer'
import auth, { requireRole } from '../middleware/auth.js'
const companyRouter = express.Router()



// for image storage
const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: "companyProfile",
        allowed_formats: ["jpg", "jpeg", "png", "webp"]
    }
})

const upload = multer({ storage, limits: { fileSize: 2 * 1024 * 1024 } })
const writers = requireRole("owner", "admin")

companyRouter.post("/create", auth, writers, upload.single("companyProfile"), CtreateCompany);
companyRouter.get("/get", auth, GetCompanyData)
// "/update" (no id) still edits the first company, for older clients
companyRouter.put("/update", auth, writers, upload.single("companyProfile"), updateCompanydata)
companyRouter.put("/update/:id", auth, writers, upload.single("companyProfile"), updateCompanydata)
companyRouter.delete("/delete/:id", auth, writers, deleteCompany)

companyRouter.post("/:id/bank", auth, writers, addBankAccount)
companyRouter.put("/:id/bank/:bankId", auth, writers, updateBankAccount)
companyRouter.delete("/:id/bank/:bankId", auth, writers, deleteBankAccount)

export default companyRouter;

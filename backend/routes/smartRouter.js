import express from "express";
import multer from "multer";
import auth from "../middleware/auth.js";
import rateLimit from "../middleware/rateLimit.js";
import { askBooks, askSuggestions } from "../controller/ask.js";
import { getRisk, getForecast, searchInvoices, checkInvoice, scanHealth, parseInvoice, scanExpense } from "../controller/smart.js";

const smartRouter = express.Router();

// the bill photo is read in memory and never stored
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf",
  "audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav", "audio/x-wav", "audio/aac", "audio/m4a", "audio/x-m4a"];
const baseType = (m) => String(m || "").split(";")[0].trim().toLowerCase();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => cb(ALLOWED.includes(baseType(file.mimetype)) ? null : new multer.MulterError("LIMIT_UNEXPECTED_FILE", "file"), ALLOWED.includes(baseType(file.mimetype))),
});
const oneFile = (req, res, next) =>
  upload.single("file")(req, res, (err) => {
    if (!err) return next();
    const big = err.code === "LIMIT_FILE_SIZE";
    res.status(400).json({ success: false, message: big ? "That file is too large (5 MB max)." : "Please upload a photo (JPG, PNG, WebP) a PDF or a voice recording." });
  });

smartRouter.get("/risk", auth, getRisk);
smartRouter.get("/forecast", auth, getForecast);
smartRouter.get("/health", auth, rateLimit({ windowMs: 60_000, max: 10 }), scanHealth);
smartRouter.get("/search", auth, rateLimit({ windowMs: 60_000, max: 60 }), searchInvoices);
smartRouter.post("/check", auth, rateLimit({ windowMs: 60_000, max: 120 }), checkInvoice);
smartRouter.get("/ask/suggestions", auth, askSuggestions);
smartRouter.post("/ask", auth, rateLimit({ windowMs: 60_000, max: 20 }), askBooks);
smartRouter.post("/scan-expense", auth, rateLimit({ windowMs: 60_000, max: 12 }), oneFile, scanExpense);
smartRouter.post("/parse-invoice", auth, rateLimit({ windowMs: 60_000, max: 12 }), oneFile, parseInvoice);

export default smartRouter;

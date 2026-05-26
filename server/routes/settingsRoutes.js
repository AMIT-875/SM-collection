import express from "express";
import multer from "multer";
import path from "path";
import { checkPincode, getSettings, updateSettings } from "../controllers/settingsController.js";
import { adminOnly } from "../middleware/adminMiddleware.js";
import { protect } from "../middleware/authMiddleware.js";

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|webp/;
  const ok = allowed.test(path.extname(file.originalname).toLowerCase()) && allowed.test(file.mimetype);
  cb(ok ? null : new Error("Only image files are allowed"), ok);
};

const upload = multer({ storage: multer.memoryStorage(), fileFilter });
const router = express.Router();

router.get("/", getSettings);
router.get("/pincodes/check/:pincode", checkPincode);
router.put("/", protect, adminOnly, upload.single("logo"), updateSettings);

export default router;

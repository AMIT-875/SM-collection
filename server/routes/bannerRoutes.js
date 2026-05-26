import express from "express";
import multer from "multer";
import path from "path";
import { createBanner, deleteBanner, getAllBanners, getBanners, updateBanner } from "../controllers/bannerController.js";
import { adminOnly } from "../middleware/adminMiddleware.js";
import { protect } from "../middleware/authMiddleware.js";

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|webp/;
  const ok = allowed.test(path.extname(file.originalname).toLowerCase()) && allowed.test(file.mimetype);
  if (ok) return cb(null, true);
  const error = new Error("Only JPG, PNG, or WEBP images are allowed");
  error.status = 400;
  cb(error, false);
};

const upload = multer({ storage: multer.memoryStorage(), fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });
const router = express.Router();

router.get("/admin/all", protect, adminOnly, getAllBanners);
router.route("/").get(getBanners).post(protect, adminOnly, upload.single("image"), createBanner);
router.route("/:id").put(protect, adminOnly, upload.single("image"), updateBanner).delete(protect, adminOnly, deleteBanner);

export default router;

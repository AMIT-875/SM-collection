import express from "express";
import multer from "multer";
import path from "path";
import {
  bulkHomeCards,
  createHomeCard,
  deleteHomeCard,
  duplicateHomeCard,
  getAllHomeCards,
  getHomeCards,
  reorderHomeCards,
  trackHomeCardClick,
  trackHomeCardImpressions,
  updateHomeCard
} from "../controllers/homeCardController.js";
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
const mediaUpload = upload.fields([
  { name: "image", maxCount: 1 },
  { name: "mobileImage", maxCount: 1 },
  { name: "secondaryImage", maxCount: 1 },
  { name: "slide_images", maxCount: 12 }
]);

const router = express.Router();

router.post("/track/impressions", trackHomeCardImpressions);
router.post("/:id/track-click", trackHomeCardClick);
router.get("/admin/all", protect, adminOnly, getAllHomeCards);
router.put("/reorder", protect, adminOnly, reorderHomeCards);
router.post("/bulk", protect, adminOnly, bulkHomeCards);
router.route("/").get(getHomeCards).post(protect, adminOnly, mediaUpload, createHomeCard);
router.post("/:id/duplicate", protect, adminOnly, duplicateHomeCard);
router.route("/:id").put(protect, adminOnly, mediaUpload, updateHomeCard).delete(protect, adminOnly, deleteHomeCard);

export default router;

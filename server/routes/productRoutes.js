import express from "express";
import multer from "multer";
import path from "path";
import { createProduct, deleteProduct, getProduct, getProductBySlug, getProducts, updateProduct } from "../controllers/productController.js";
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
const fields = upload.fields([
  { name: "main_image", maxCount: 1 },
  { name: "gallery_images", maxCount: 4 },
  { name: "color_images", maxCount: 20 }
]);

const router = express.Router();
router.route("/").get(getProducts).post(protect, adminOnly, fields, createProduct);
router.get("/slug/:slug", getProductBySlug);
router.route("/:id").get(getProduct).put(protect, adminOnly, fields, updateProduct).delete(protect, adminOnly, deleteProduct);
export default router;

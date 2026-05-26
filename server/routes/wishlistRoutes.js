import express from "express";
import { addWishlistItem, getWishlist, removeWishlistItem } from "../controllers/wishlistController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protect, getWishlist);
router.post("/:productId", protect, addWishlistItem);
router.delete("/:productId", protect, removeWishlistItem);

export default router;

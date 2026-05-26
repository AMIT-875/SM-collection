import express from "express";
import { createOrder, downloadInvoice, getMyOrders, getOrders, requestReturn, updateOrderStatus, updateReturnRefund, updateShippingDetails } from "../controllers/orderController.js";
import { adminOnly } from "../middleware/adminMiddleware.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();
router.post("/", protect, createOrder);
router.get("/my", protect, getMyOrders);
router.get("/", protect, adminOnly, getOrders);
router.get("/:id/invoice", protect, downloadInvoice);
router.post("/:id/return", protect, requestReturn);
router.put("/:id/status", protect, adminOnly, updateOrderStatus);
router.put("/:id/shipping", protect, adminOnly, updateShippingDetails);
router.put("/:id/return-refund", protect, adminOnly, updateReturnRefund);
export default router;

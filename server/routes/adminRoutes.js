import express from "express";
import { addCustomerNote, bulkUpdateProductStatus, deleteCustomer, getAdminProducts, getCustomerProfile, getCustomers, getStats, updateCustomerStatus } from "../controllers/adminController.js";
import { adminOnly } from "../middleware/adminMiddleware.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();
router.get("/stats", protect, adminOnly, getStats);
router.get("/products", protect, adminOnly, getAdminProducts);
router.patch("/products/bulk-status", protect, adminOnly, bulkUpdateProductStatus);
router.get("/customers", protect, adminOnly, getCustomers);
router.get("/customers/:id", protect, adminOnly, getCustomerProfile);
router.patch("/customers/:id/status", protect, adminOnly, updateCustomerStatus);
router.post("/customers/:id/notes", protect, adminOnly, addCustomerNote);
router.delete("/customers/:id", protect, adminOnly, deleteCustomer);
export default router;

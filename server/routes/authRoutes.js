import express from "express";
import rateLimit from "express-rate-limit";
import { changePassword, forgotPassword, googleLogin, login, logout, logoutAll, me, refresh, register, resetPassword, sendOtp, updateProfile, verifyOtp } from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();
const otpLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 5, standardHeaders: true, legacyHeaders: false });
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false });

router.post("/register", register);
router.post("/login", loginLimiter, login);
router.post("/forgot-password", loginLimiter, forgotPassword);
router.post("/reset-password", loginLimiter, resetPassword);
router.post("/otp/send", otpLimiter, sendOtp);
router.post("/otp/verify", otpLimiter, verifyOtp);
router.post("/google", loginLimiter, googleLogin);
router.post("/refresh", refresh);
router.post("/logout", protect, logout);
router.post("/logout-all", protect, logoutAll);
router.get("/me", protect, me);
router.put("/profile", protect, updateProfile);
router.put("/change-password", protect, changePassword);
export default router;

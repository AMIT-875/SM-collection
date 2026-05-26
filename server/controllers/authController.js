import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import crypto from "crypto";
import User from "../models/User.js";
import { sendSms } from "../services/smsService.js";
import { sendEmail } from "../services/notificationService.js";
import { isServiceablePincode } from "../utils/pincode.js";

const ACCESS_TOKEN_TTL = process.env.ACCESS_TOKEN_TTL || "30m";
const REFRESH_TOKEN_TTL = process.env.REFRESH_TOKEN_TTL || "30d";
const REFRESH_COOKIE_NAME = "sm_refresh_token";
const otpStore = new Map();
const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_WINDOW_MS = 10 * 60 * 1000;
const MAX_RESENDS = 3;
const MAX_VERIFY_ATTEMPTS = 5;

const refreshSecret = () => process.env.REFRESH_TOKEN_SECRET || process.env.JWT_SECRET;
const createAccessToken = (id) => jwt.sign({ id, type: "access" }, process.env.JWT_SECRET, { expiresIn: ACCESS_TOKEN_TTL });
const createRefreshToken = (id) => jwt.sign({ id, type: "refresh", nonce: crypto.randomUUID() }, refreshSecret(), { expiresIn: REFRESH_TOKEN_TTL });
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
const normalizeRole = (role) => (role === "customer" ? "user" : role || "user");

const cookieOptions = {
  httpOnly: true,
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/api/auth",
  maxAge: 30 * 24 * 60 * 60 * 1000
};

const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  phoneVerified: user.phoneVerified,
  avatar: user.avatar,
  role: normalizeRole(user.role),
  address: user.address,
  authProvider: user.authProvider,
  lastLoginAt: user.lastLoginAt
});

const validatePhone = (phone) => /^[6-9]\d{9}$/.test(String(phone || "").trim());
const normalizePhone = (phone) => String(phone || "").trim();
const normalizeEmail = (email) => String(email || "").trim().toLowerCase();
const parseCookie = (req, name) => {
  const cookies = String(req.headers.cookie || "").split(";").map((cookie) => cookie.trim());
  const target = cookies.find((cookie) => cookie.startsWith(`${name}=`));
  return target ? decodeURIComponent(target.slice(name.length + 1)) : "";
};

const setRefreshCookie = (res, token) => {
  res.cookie(REFRESH_COOKIE_NAME, token, cookieOptions);
};

const clearRefreshCookie = (res) => {
  res.clearCookie(REFRESH_COOKIE_NAME, { ...cookieOptions, maxAge: undefined });
};

const attachSession = async (req, res, user) => {
  const token = createAccessToken(user._id);
  const refreshToken = createRefreshToken(user._id);
  user.sessions = [
    ...(user.sessions || []).slice(-4),
    {
      tokenHash: hashToken(refreshToken),
      userAgent: req.get("user-agent") || "",
      ip: req.ip || "",
      createdAt: new Date(),
      lastUsedAt: new Date()
    }
  ];
  user.lastLoginAt = new Date();
  user.failedLoginAttempts = 0;
  user.lockedUntil = undefined;
  user.activityLogs = [
    ...(user.activityLogs || []).slice(-19),
    {
      type: "login",
      status: "success",
      provider: user.authProvider || "password",
      userAgent: req.get("user-agent") || "",
      ip: req.ip || "",
      message: "Successful login",
      createdAt: new Date()
    }
  ];
  await user.save();
  setRefreshCookie(res, refreshToken);
  return { user: publicUser(user), token };
};

const validateAddress = async (address = {}) => {
  const required = ["fullName", "phone", "address", "city", "state", "pincode"];
  for (const field of required) {
    if (!String(address[field] || "").trim()) {
      throw new Error(`${field.replace(/([A-Z])/g, " $1")} is required`);
    }
  }
  if (!validatePhone(address.phone)) throw new Error("Please enter a valid 10-digit phone number");
  if (!/^\d{6}$/.test(String(address.pincode || "").trim())) throw new Error("Please enter a valid 6-digit pincode");
  if (!(await isServiceablePincode(address.pincode))) throw new Error("Delivery is not available for this pincode.");
};

const findOrCreatePhoneUser = async (phone) => {
  let user = await User.findOne({ phone });
  if (!user) {
    user = await User.create({
      name: "SM Customer",
      phone,
      phoneVerified: true,
      authProvider: "phone",
      role: "user"
    });
  } else {
    user.phoneVerified = true;
    user.authProvider = user.authProvider || "phone";
  }
  return user;
};

export const register = async (req, res) => {
  try {
    const { name, email, phone, password, confirmPassword, address } = req.body;
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: "Please fill all fields" });
    }
    if (confirmPassword !== undefined && password !== confirmPassword) return res.status(400).json({ message: "Passwords do not match" });
    if (String(password).length < 8) return res.status(400).json({ message: "Password must be at least 8 characters" });
    if (!validatePhone(phone)) return res.status(400).json({ message: "Please enter a valid 10-digit phone number" });
    if (address?.pincode) await validateAddress(address);
    const exists = await User.findOne({ $or: [{ email: normalizeEmail(email) }, { phone: normalizePhone(phone) }] });
    if (exists) return res.status(409).json({ message: "Email or phone already registered" });
    const user = await User.create({ name, email: normalizeEmail(email), phone: normalizePhone(phone), password, address, authProvider: "password", role: "user" });
    res.status(201).json(await attachSession(req, res, user));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: normalizeEmail(email) }).select("+password");
    if (user?.lockedUntil && user.lockedUntil > new Date()) {
      return res.status(423).json({ message: "Account temporarily locked. Please try again later or reset your password." });
    }
    if (!user || !(await user.matchPassword(password))) {
      if (user) {
        user.failedLoginAttempts = Number(user.failedLoginAttempts || 0) + 1;
        if (user.failedLoginAttempts >= 5) user.lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
        user.activityLogs = [
          ...(user.activityLogs || []).slice(-19),
          {
            type: "login",
            status: "failed",
            provider: "password",
            userAgent: req.get("user-agent") || "",
            ip: req.ip || "",
            message: "Invalid password",
            createdAt: new Date()
          }
        ];
        await user.save();
      }
      return res.status(401).json({ message: "Invalid email or password" });
    }
    res.json(await attachSession(req, res, user));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    if (!email) return res.status(400).json({ message: "Email is required" });
    const user = await User.findOne({ email }).select("+passwordResetTokenHash +passwordResetExpires +passwordResetUsedAt");
    const response = { message: "If an account exists, a password reset link has been sent." };
    if (!user) return res.json(response);
    const rawToken = crypto.randomBytes(32).toString("hex");
    user.passwordResetTokenHash = hashToken(rawToken);
    user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);
    user.passwordResetUsedAt = undefined;
    user.activityLogs = [
      ...(user.activityLogs || []).slice(-19),
      { type: "password_reset", status: "info", provider: "email", userAgent: req.get("user-agent") || "", ip: req.ip || "", message: "Password reset requested", createdAt: new Date() }
    ];
    await user.save();
    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const resetUrl = `${clientUrl.replace(/\/+$/, "")}/reset-password?token=${rawToken}&email=${encodeURIComponent(email)}`;
    await sendEmail({
      to: email,
      subject: "Reset your SM Collections password",
      text: `Reset your password using this secure link: ${resetUrl}. This link expires in 15 minutes.`,
      html: `<p>Reset your SM Collections password using this secure link:</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>This link expires in 15 minutes.</p>`
    });
    if (process.env.NODE_ENV !== "production") console.log("[reset:dev]", resetUrl);
    res.json(response);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const token = String(req.body.token || "").trim();
    const password = String(req.body.password || "");
    const confirmPassword = String(req.body.confirmPassword || "");
    if (!email || !token) return res.status(400).json({ message: "Reset token is required" });
    if (password.length < 8) return res.status(400).json({ message: "Password must be at least 8 characters" });
    if (password !== confirmPassword) return res.status(400).json({ message: "Passwords do not match" });
    const user = await User.findOne({ email }).select("+password +passwordResetTokenHash +passwordResetExpires +passwordResetUsedAt");
    const valid = user?.passwordResetTokenHash === hashToken(token) && user.passwordResetExpires && user.passwordResetExpires > new Date() && !user.passwordResetUsedAt;
    if (!valid) return res.status(400).json({ message: "Reset link is invalid or expired" });
    user.password = password;
    user.passwordResetUsedAt = new Date();
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    user.failedLoginAttempts = 0;
    user.lockedUntil = undefined;
    user.sessions = [];
    user.authProvider = user.authProvider || "password";
    user.activityLogs = [
      ...(user.activityLogs || []).slice(-19),
      { type: "password_reset", status: "success", provider: "email", userAgent: req.get("user-agent") || "", ip: req.ip || "", message: "Password reset completed", createdAt: new Date() }
    ];
    await user.save();
    clearRefreshCookie(res);
    res.json({ message: "Password reset successful. Please login again." });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const sendOtp = async (req, res) => {
  try {
    const phone = normalizePhone(req.body.phone);
    if (!validatePhone(phone)) return res.status(400).json({ message: "Enter a valid 10-digit Indian phone number" });

    const now = Date.now();
    const existing = otpStore.get(phone);
    const resendCount = existing && now - existing.windowStartedAt < RESEND_WINDOW_MS ? existing.resendCount + 1 : 1;
    if (resendCount > MAX_RESENDS) {
      return res.status(429).json({ message: "Too many OTP requests. Please try again later." });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    otpStore.set(phone, {
      hash: await bcrypt.hash(otp, 10),
      expiresAt: now + OTP_TTL_MS,
      resendCount,
      verifyAttempts: 0,
      windowStartedAt: existing?.windowStartedAt && now - existing.windowStartedAt < RESEND_WINDOW_MS ? existing.windowStartedAt : now
    });

    await sendSms({ to: `+91${phone}`, message: `Your SM Collections OTP is ${otp}. It expires in 5 minutes.` });
    if (process.env.NODE_ENV !== "production") console.log(`[otp:dev] ${phone} -> ${otp}`);
    res.json({
      message: process.env.NODE_ENV === "production" ? "OTP sent" : "OTP generated. Check backend console in development.",
      expiresIn: Math.floor(OTP_TTL_MS / 1000),
      resendAfter: 30
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const verifyOtp = async (req, res) => {
  try {
    const phone = normalizePhone(req.body.phone);
    const otp = String(req.body.otp || "").trim();
    if (!validatePhone(phone)) return res.status(400).json({ message: "Enter a valid 10-digit Indian phone number" });
    if (!/^\d{6}$/.test(otp)) return res.status(400).json({ message: "Enter the 6-digit OTP" });

    const record = otpStore.get(phone);
    if (!record || Date.now() > record.expiresAt) {
      otpStore.delete(phone);
      return res.status(400).json({ message: "OTP expired. Please request a new OTP." });
    }
    if (record.verifyAttempts >= MAX_VERIFY_ATTEMPTS) {
      otpStore.delete(phone);
      return res.status(429).json({ message: "Too many wrong OTP attempts. Please request a new OTP." });
    }

    const ok = await bcrypt.compare(otp, record.hash);
    if (!ok) {
      record.verifyAttempts += 1;
      otpStore.set(phone, record);
      return res.status(400).json({ message: "Invalid OTP" });
    }

    otpStore.delete(phone);
    const user = await findOrCreatePhoneUser(phone);
    res.json({ ...(await attachSession(req, res, user)), isNewUser: !user.address?.pincode });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const googleLogin = async (req, res) => {
  try {
    const credential = String(req.body.credential || "").trim();
    if (!credential) return res.status(400).json({ message: "Google credential is required" });
    if (!process.env.GOOGLE_CLIENT_ID) return res.status(503).json({ message: "Google login is not configured" });

    const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
    if (!response.ok) return res.status(401).json({ message: "Google verification failed" });
    const profile = await response.json();
    if (profile.aud !== process.env.GOOGLE_CLIENT_ID) return res.status(401).json({ message: "Google client mismatch" });
    if (profile.email_verified !== "true" && profile.email_verified !== true) return res.status(401).json({ message: "Google email is not verified" });

    const email = normalizeEmail(profile.email);
    let user = await User.findOne({ $or: [{ googleId: profile.sub }, { email }] });
    if (!user) {
      user = await User.create({
        name: profile.name || email.split("@")[0] || "SM Customer",
        email,
        avatar: profile.picture || "",
        googleId: profile.sub,
        authProvider: "google"
      });
    } else {
      user.googleId = user.googleId || profile.sub;
      user.email = user.email || email;
      user.name = user.name || profile.name || "SM Customer";
      user.avatar = profile.picture || user.avatar || "";
      user.authProvider = user.authProvider || "google";
    }

    res.json({ ...(await attachSession(req, res, user)), isNewUser: !user.address?.pincode });
  } catch (error) {
    res.status(500).json({ message: error.message || "Google login failed" });
  }
};

export const refresh = async (req, res) => {
  try {
    const refreshToken = parseCookie(req, REFRESH_COOKIE_NAME);
    if (!refreshToken) return res.status(401).json({ message: "Refresh token missing" });
    const decoded = jwt.verify(refreshToken, refreshSecret());
    if (decoded.type !== "refresh") return res.status(401).json({ message: "Invalid refresh token" });

    const user = await User.findById(decoded.id);
    const tokenHash = hashToken(refreshToken);
    const session = user?.sessions?.find((item) => item.tokenHash === tokenHash);
    if (!user || !session) return res.status(401).json({ message: "Session expired" });

    session.lastUsedAt = new Date();
    await user.save();
    res.json({ user: publicUser(user), token: createAccessToken(user._id) });
  } catch (error) {
    clearRefreshCookie(res);
    res.status(401).json({ message: "Session expired. Please login again." });
  }
};

export const logout = async (req, res) => {
  try {
    const refreshToken = parseCookie(req, REFRESH_COOKIE_NAME);
    if (refreshToken && req.user?._id) {
      await User.findByIdAndUpdate(req.user._id, { $pull: { sessions: { tokenHash: hashToken(refreshToken) } } });
    }
    clearRefreshCookie(res);
    res.json({ message: "Logged out" });
  } catch (error) {
    clearRefreshCookie(res);
    res.json({ message: "Logged out" });
  }
};

export const logoutAll = async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { $set: { sessions: [] } });
  clearRefreshCookie(res);
  res.json({ message: "Logged out from all devices" });
};

export const updateProfile = async (req, res) => {
  try {
    const { name, email, address } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (address) await validateAddress(address);
    if (name) user.name = name;
    if (email) user.email = normalizeEmail(email);
    if (address) {
      user.address = {
        fullName: address.fullName || "",
        phone: address.phone || user.phone || "",
        address: address.address || "",
        city: address.city || "",
        state: address.state || "",
        pincode: address.pincode || ""
      };
      user.phone = normalizePhone(address.phone || user.phone);
    }
    await user.save();
    res.json({ user: publicUser(user) });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const me = async (req, res) => {
  res.json({ user: req.user });
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: "Current password and a 6+ character new password are required" });
    }
    const user = await User.findById(req.user._id).select("+password");
    if (!user || !(await user.matchPassword(currentPassword))) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }
    user.password = newPassword;
    await user.save();
    res.json({ message: "Password changed" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

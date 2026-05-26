import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import rateLimit from "express-rate-limit";
import fs from "fs/promises";
import helmet from "helmet";
import path from "path";
import { fileURLToPath } from "url";
import connectDB from "./config/db.js";
import adminRoutes from "./routes/adminRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import bannerRoutes from "./routes/bannerRoutes.js";
import homeCardRoutes from "./routes/homeCardRoutes.js";
import couponRoutes from "./routes/couponRoutes.js";
import logisticsRoutes from "./routes/logisticsRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import otpRoutes from "./routes/otpRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import searchRoutes from "./routes/searchRoutes.js";
import settingsRoutes from "./routes/settingsRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, "../.env");
const uploadsDir = path.join(__dirname, "uploads");

dotenv.config({ path: envPath });

const app = express();

const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
const envOrigins = String(process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins = [
  clientUrl,
  ...envOrigins,
  "http://localhost:5173",
  "http://127.0.0.1:5173"
].filter(Boolean);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 500, standardHeaders: true, legacyHeaders: false }));
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    if (process.env.NODE_ENV !== "production" && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked origin: ${origin}`));
  },
  credentials: true
}));

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(uploadsDir, {
  fallthrough: false,
  maxAge: process.env.NODE_ENV === "production" ? "7d" : 0
}));

app.get("/", (req, res) => res.json({ message: "SM Collections API is running" }));
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    app: "SM Collections API",
    port: Number(process.env.PORT) || 5000,
    clientUrl,
    allowedOrigins
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/otp", otpRoutes);
app.use("/api/banners", bannerRoutes);
app.use("/api/home-cards", homeCardRoutes);
app.use("/api/coupons", couponRoutes);
app.use("/api/logistics", logisticsRoutes);
app.use("/api/products", productRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/wishlist", wishlistRoutes);

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, next) => {
  const status = err.status || (err.name === "MulterError" ? 400 : 500);
  const uploadMessages = {
    LIMIT_FILE_SIZE: "Image must be 5MB or smaller",
    LIMIT_UNEXPECTED_FILE: "Too many files uploaded"
  };
  const rawMessage = uploadMessages[err.code] || err.message || "Server error";
  const message = process.env.NODE_ENV === "production" && status === 500 ? "Server error" : rawMessage;
  console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, {
    status,
    message: rawMessage,
    stack: process.env.NODE_ENV === "production" ? undefined : err.stack
  });
  res.status(status).json({ message });
});

const parsePort = (value) => {
  const port = Number(value || 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT value: ${value}`);
  }
  return port;
};

const validateStartupConfig = () => {
  const required = ["MONGO_URI", "JWT_SECRET"];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing required environment variable(s): ${missing.join(", ")}`);
  }
  if (!process.env.REFRESH_TOKEN_SECRET) {
    console.warn("REFRESH_TOKEN_SECRET is not set. Falling back to JWT_SECRET for local development.");
  }
  if (!process.env.GOOGLE_CLIENT_ID) {
    console.warn("GOOGLE_CLIENT_ID is not set. Google login will return a configuration error.");
  }
};

const startServer = async () => {
  validateStartupConfig();
  await fs.mkdir(uploadsDir, { recursive: true });
  await connectDB();

  const PORT = parsePort(process.env.PORT);

  const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log("API ready");
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`Port ${PORT} is already in use. Another backend is already listening there.`);
      console.error("Use the existing API, stop the old Node process, or set PORT to a free value and update client/.env VITE_API_URL.");
      process.exit(1);
    }

    console.error("Server error:", err);
    process.exit(1);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received. Closing HTTP server...`);
    server.close(() => process.exit(0));
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
};

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection:", reason);
  process.exit(1);
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught exception:", error);
  process.exit(1);
});

startServer().catch((error) => {
  console.error("Backend startup failed:", error.message);
  if (process.env.NODE_ENV !== "production") console.error(error.stack);
  process.exit(1);
});

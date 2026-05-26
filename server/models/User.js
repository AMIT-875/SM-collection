import bcrypt from "bcrypt";
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    phone: { type: String, unique: true, sparse: true, trim: true },
    phoneVerified: { type: Boolean, default: false },
    isBlocked: { type: Boolean, default: false },
    blockedReason: { type: String, default: "" },
    customerStatus: { type: String, enum: ["Active", "VIP", "Blocked", "Inactive"], default: "Active" },
    adminNotes: [
      {
        note: { type: String, trim: true },
        createdAt: { type: Date, default: Date.now }
      }
    ],
    recentlyViewed: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    couponsUsed: [{ type: String, trim: true }],
    paymentMethods: [{ type: String, trim: true }],
    avatar: { type: String, default: "" },
    googleId: { type: String, unique: true, sparse: true },
    authProvider: { type: String, enum: ["phone", "google", "password"], default: "phone" },
    lastLoginAt: { type: Date },
    failedLoginAttempts: { type: Number, default: 0, min: 0 },
    lockedUntil: { type: Date },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    passwordResetUsedAt: { type: Date, select: false },
    password: { type: String, minlength: 6, select: false },
    role: { type: String, enum: ["user", "customer", "admin", "staff"], default: "user" },
    address: {
      fullName: { type: String, default: "" },
      phone: { type: String, default: "" },
      address: { type: String, default: "" },
      city: { type: String, default: "" },
      state: { type: String, default: "" },
      pincode: { type: String, default: "" }
    },
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    sessions: [
      {
        tokenHash: { type: String, required: true },
        userAgent: { type: String, default: "" },
        ip: { type: String, default: "" },
        createdAt: { type: Date, default: Date.now },
        lastUsedAt: { type: Date, default: Date.now }
      }
    ],
    activityLogs: [
      {
        type: { type: String, default: "login" },
        status: { type: String, enum: ["success", "failed", "info"], default: "info" },
        provider: { type: String, default: "" },
        userAgent: { type: String, default: "" },
        ip: { type: String, default: "" },
        message: { type: String, default: "" },
        createdAt: { type: Date, default: Date.now }
      }
    ]
  },
  { timestamps: true }
);

userSchema.index({ role: 1, createdAt: -1 });
userSchema.index({ isBlocked: 1 });

userSchema.pre("save", async function hashPassword(next) {
  if (!this.password || !this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.matchPassword = function matchPassword(password) {
  if (!this.password) return false;
  return bcrypt.compare(password, this.password);
};

export default mongoose.model("User", userSchema);

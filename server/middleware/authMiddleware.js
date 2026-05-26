import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not authorized, token missing" });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is required");
    }

    const decoded = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET);
    if (decoded.type && decoded.type !== "access") {
      return res.status(401).json({ message: "Not authorized, invalid token type" });
    }
    req.user = await User.findById(decoded.id).select("-password");
    if (!req.user) return res.status(401).json({ message: "User not found" });
    if (req.user.isBlocked) return res.status(403).json({ message: "Account is blocked. Please contact support." });

    next();
  } catch (error) {
    if (error.message === "JWT_SECRET is required") return next(error);
    return res.status(401).json({ message: "Not authorized, token failed" });
  }
};

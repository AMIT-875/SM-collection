export const adminOnly = (req, res, next) => {
  if (req.user?.role === "admin") return next();
  return res.status(403).json({ message: "Admin access required" });
};

export const staffOrAdmin = (req, res, next) => {
  if (["admin", "staff"].includes(req.user?.role)) return next();
  return res.status(403).json({ message: "Staff access required" });
};

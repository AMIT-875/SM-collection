export const normalizeRole = (role) => (role === "customer" ? "user" : role || "user");

export const requireRoles = (...roles) => (req, res, next) => {
  const allowed = roles.map(normalizeRole);
  const actual = normalizeRole(req.user?.role);
  if (allowed.includes(actual)) return next();
  return res.status(403).json({ message: `${roles.join(" or ")} access required` });
};

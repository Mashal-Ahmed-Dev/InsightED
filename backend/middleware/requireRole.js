// backend/middleware/requireRole.js
module.exports = function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    // auth middleware should already have set req.user
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    next();
  };
};

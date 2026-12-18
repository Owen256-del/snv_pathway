const requireSuperadmin = (req, res, next) => {
  if (String(req.user.role || "").toLowerCase() !== "superadmin") {
    return res.status(403).json({
      message: "Access denied. Superadmin only.",
    });
  }

  next();
};

module.exports = requireSuperadmin;

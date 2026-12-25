const pool = require("../config/db");

const requireAdmin = (req, res, next) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: "Authentication required." });
  }

  pool
    .query("SELECT role FROM users WHERE id = $1", [userId])
    .then((result) => {
      if (!result.rows.length) {
        return res.status(401).json({ message: "Account not found." });
      }

      const role = String(result.rows[0].role || "").toLowerCase();
      if (!["admin", "superadmin"].includes(role)) {
        return res.status(403).json({
          message: "Access denied. Admin only.",
        });
      }

      req.user.role = role;
      next();
    })
    .catch((error) => {
      console.error("Verify admin role error:", error);
      res.status(500).json({ message: "Could not verify admin access." });
    });
};

module.exports = requireAdmin;

const express = require("express");
const protect = require("../middleware/authMiddleware");
const requireAdmin = require("../middleware/adminMiddleware");

const { promoteToAlumni } = require("../controllers/adminController");

const router = express.Router();

router.patch(
  "/users/:userId/promote-to-alumni",
  protect,
  requireAdmin,
  promoteToAlumni,
);

module.exports = router;

const express = require("express");
const protect = require("../middleware/authMiddleware");
const requireAlumni = require("../middleware/roleMiddleware");
const {
  getAlumniByCareer,
  getAlumniById,
  getMyAlumniProfile,
  updateMyAlumniProfile,
} = require("../controllers/alumni");
const router = express.Router();

router.get("/me", protect, requireAlumni, getMyAlumniProfile);
router.put("/me", protect, requireAlumni, updateMyAlumniProfile);

router.get("/career/:careerId", getAlumniByCareer);
router.get("/:alumniId", getAlumniById);

module.exports = router;

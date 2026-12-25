const express = require("express");

const {
  getMyExperiences,
  addExperience,
  updateExperience,
  deleteExperience,
} = require("../controllers/experienceController");

const protect = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", protect, getMyExperiences);
router.post("/", protect, addExperience);
router.put("/:experienceId", protect, updateExperience);
router.delete("/:experienceId", protect, deleteExperience);

module.exports = router;

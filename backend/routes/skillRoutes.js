const express = require("express");

const {
  getStudentSkills,
  currentSkills,
  getSkillGap,
  getSkillTopics,
  saveTopicProgress,
  getSkillAssessment,
} = require("../controllers/skillController");

const protect = require("../middleware/authMiddleware");

const router = express.Router();

// Existing endpoints
router.get("/my-skills", protect, getStudentSkills);
router.get("/gap/:careerId", protect, getSkillGap);
router.post("/current-skills", protect, currentSkills);

// New topic assessment endpoints
router.get("/topics/:skillId", protect, getSkillTopics);
router.put("/topics/:topicId/progress", protect, saveTopicProgress);
router.get("/assessment/:skillId", protect, getSkillAssessment);

module.exports = router;

const express = require("express");

const {
  getMyResources,
  getMyProjects,
  getMyProgress,
  updateResourceProgress,
  updateProjectProgress,
} = require("../controllers/buildcontroller");

const protect = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/resources", protect, getMyResources);
router.get("/projects", protect, getMyProjects);
router.get("/progress", protect, getMyProgress);

router.put("/resources/:resourceId/progress", protect, updateResourceProgress);
router.put("/projects/:projectId/progress", protect, updateProjectProgress);

module.exports = router;

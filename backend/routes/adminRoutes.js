const express = require("express");
const protect = require("../middleware/authMiddleware");
const requireAdmin = require("../middleware/adminMiddleware");
const requireSuperadmin = require("../middleware/superadminMiddleware");

const {
  getDashboardStats,
  getUsers,
  getMentorships,
  getAdminAlumni,
  archiveAlumni,
  restoreAlumni,
  updateUser,
  getCareers,
  createCareer,
  updateCareer,
  deleteCareer,
  getOpportunities,
  createOpportunity,
  updateOpportunity,
  deleteOpportunity,
  promoteToAlumni,
  promoteToAdmin,
  demoteAdmin,
} = require("../controllers/adminController");
const {
  getFields,
  createField,
  updateField,
  deleteField,
  getSkills,
  createSkill,
  updateSkill,
  deleteSkill,
  getCareerSkillRequirements,
  replaceCareerSkillRequirements,
  getProjects,
  createProject,
  updateProject,
  deleteProject,
  getResources,
  createResource,
  updateResource,
  deleteResource,
} = require("../controllers/adminContentController");

const router = express.Router();

router.use(protect, requireAdmin);

router.get("/dashboard/stats", getDashboardStats);

router.get("/users", getUsers);
router.get("/mentorships", getMentorships);
router.get("/alumni", getAdminAlumni);
router.patch("/alumni/:alumniId/archive", requireSuperadmin, archiveAlumni);
router.patch("/alumni/:alumniId/restore", requireSuperadmin, restoreAlumni);
router.patch("/users/:userId", updateUser);
router.patch("/users/:userId/promote-to-admin", promoteToAdmin);
router.patch("/users/:userId/promote-to-alumni", promoteToAlumni);
router.patch("/users/:userId/demote-admin", requireSuperadmin, demoteAdmin);

router.get("/careers", getCareers);
router.post("/careers", createCareer);
router.put("/careers/:careerId", updateCareer);
router.delete("/careers/:careerId", deleteCareer);
router.get("/careers/:careerId/skills", getCareerSkillRequirements);
router.put("/careers/:careerId/skills", replaceCareerSkillRequirements);

router.get("/opportunities", getOpportunities);
router.post("/opportunities", createOpportunity);
router.put("/opportunities/:opportunityId", updateOpportunity);
router.delete("/opportunities/:opportunityId", deleteOpportunity);

router.get("/fields", getFields);
router.post("/fields", createField);
router.put("/fields/:fieldId", updateField);
router.delete("/fields/:fieldId", deleteField);

router.get("/skills", getSkills);
router.post("/skills", createSkill);
router.put("/skills/:skillId", updateSkill);
router.delete("/skills/:skillId", deleteSkill);

router.get("/projects", getProjects);
router.post("/projects", createProject);
router.put("/projects/:projectId", updateProject);
router.delete("/projects/:projectId", deleteProject);

router.get("/resources", getResources);
router.post("/resources", createResource);
router.put("/resources/:resourceId", updateResource);
router.delete("/resources/:resourceId", deleteResource);

module.exports = router;

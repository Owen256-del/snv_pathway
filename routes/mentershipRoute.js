const express = require("express");
const protect = require("../middleware/authMiddleware");
const requireAlumni = require("../middleware/roleMiddleware");
const {
  getMyMentorshipRequests,
  sendMentorshipRequest,
  getAlumniRequests,
  respondToMentorshipRequest,
  cancelMentorship,
  updateMentorshipRequest,
  deleteMentorshipRequest,
} = require("../controllers/mentorshipController");

const router = express.Router();
router.post("/:alumniId/mentorship", protect, sendMentorshipRequest);
router.get("/my-requests", protect, getMyMentorshipRequests);
router.patch(
  "/requests/:requestId/respond",
  protect,
  requireAlumni,
  respondToMentorshipRequest,
);
router.patch(
  "/requests/:requestId/cancel",
  protect,
  requireAlumni,
  cancelMentorship,
);
router.get("/alumni-requests", protect, requireAlumni, getAlumniRequests);
module.exports = router;

router.patch("/requests/:requestId", protect, updateMentorshipRequest);

router.delete("/requests/:requestId", protect, deleteMentorshipRequest);

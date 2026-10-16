const express = require("express");
const protect = require("../middleware/authMiddleware");
const {
  getMyMentorshipRequests,
  sendMentorshipRequest,
  getAlumniRequests,
  respondToMentorshipRequest,
} = require("../controllers/mentorshipController");

const router = express.Router();
router.post("/:alumniId/mentorship", protect, sendMentorshipRequest);
router.get("/my-requests", protect, getMyMentorshipRequests);
router.patch(
  "/requests/:requestId/respond",
  protect,
  respondToMentorshipRequest,
);
router.get("/alumni-requests", protect, getAlumniRequests);
module.exports = router;

const express = require("express");
const router = express.Router();

const { getMyPathway } = require("../controllers/pathwayController");
const protect = require("../middleware/authMiddleware");

router.get("/", protect, getMyPathway);

module.exports = router;

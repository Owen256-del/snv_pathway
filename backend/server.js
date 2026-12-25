const express = require("express");
const cors = require("cors");
const app = express();

app.use(cors());
app.use(express.json());

const authRoutes = require("./routes/authRoutes");
app.use("/api/auth", authRoutes);

const careerRoutes = require("./routes/careerRoute");
app.use("/api/careers", careerRoutes);

const skillRoutes = require("./routes/skillRoutes");
app.use("/api/skills", skillRoutes);

const opportunityRoutes = require("./routes/opportunityRoute");
app.use("/api/opportunities", opportunityRoutes);

const alumniRoute = require("./routes/alumniRoute");

app.use("/api/alumni", alumniRoute);

const pathwayRoute = require("./routes/pathWayRoute");
app.use("/api/pathway", pathwayRoute);

const mentorshipRoute = require("./routes/mentershipRoute");
app.use("/api/mentorship", mentorshipRoute);
const PORT = process.env.PORT || 5000;

const pool = require("./config/db");

// protected route test
const protect = require("./middleware/authMiddleware");

app.get("/api/protected", protect, (req, res) => {
  res.json({ message: "This is a protected route", user: req.user });
});

// actual protected rooute

const userRoutes = require("./routes/userRoute");
app.use("/api/users", userRoutes);

// admin routes
const adminRoutes = require("./routes/adminRoutes");
app.use("/api/admin", adminRoutes);

const fieldsRoutes = require("./routes/fieldsRoutes");

app.use("/api/fields", fieldsRoutes);

app.use("/api/build", require("./routes/buildRoutes"));

app.use("/api/experiences", require("./routes/experienceRoutes"));

app.get("/", (req, res) => {
  res.json({
    message: "SNV Pathway API is running 🚀",
  });
});

app.get("/api/test-db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({
      message: "Database connection successful",
      time: result.rows[0].now,
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ message: "Database connection failed", error: error.message });
  }
});
app.listen(PORT, "0.0.0.0", () => {
  console.log(`SNV Pathway API is running on port ${PORT}`);
});

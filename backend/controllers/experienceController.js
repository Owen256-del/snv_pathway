const pool = require("../config/db");

const allowedTypes = [
  "internship",
  "research",
  "volunteering",
  "part_time",
  "employment",
  "other",
];

const allowedStatuses = ["in_progress", "completed"];

// ========================================
// GET MY EXPERIENCES
// GET /api/experiences
// ========================================
const getMyExperiences = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT *
             FROM student_experiences
             WHERE user_id = $1
             ORDER BY start_date DESC, created_at DESC`,
      [req.user.id],
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Get experiences error:", error);
    res.status(500).json({
      message: "Failed to retrieve experiences.",
    });
  }
};

// ========================================
// ADD EXPERIENCE
// POST /api/experiences
// ========================================
const addExperience = async (req, res) => {
  try {
    const {
      title,
      organization,
      experience_type,
      location,
      description,
      skills_gained,
      start_date,
      end_date,
      status,
      evidence_url,
    } = req.body;

    if (
      !title?.trim() ||
      !organization?.trim() ||
      !experience_type ||
      !start_date
    ) {
      return res.status(400).json({
        message:
          "Title, organization, experience type and start date are required.",
      });
    }

    if (!allowedTypes.includes(experience_type)) {
      return res.status(400).json({
        message: "Invalid experience type.",
      });
    }

    const experienceStatus = status || "in_progress";

    if (!allowedStatuses.includes(experienceStatus)) {
      return res.status(400).json({
        message: "Invalid experience status.",
      });
    }

    const result = await pool.query(
      `INSERT INTO student_experiences (
                user_id,
                title,
                organization,
                experience_type,
                location,
                description,
                skills_gained,
                start_date,
                end_date,
                status,
                evidence_url
            )
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
            RETURNING *`,
      [
        req.user.id,
        title.trim(),
        organization.trim(),
        experience_type,
        location || null,
        description || null,
        skills_gained || null,
        start_date,
        end_date || null,
        experienceStatus,
        evidence_url || null,
      ],
    );

    res.status(201).json({
      message: "Experience added successfully.",
      experience: result.rows[0],
    });
  } catch (error) {
    console.error("Add experience error:", error);

    res.status(500).json({
      message: "Failed to add experience.",
    });
  }
};

// ========================================
// UPDATE EXPERIENCE
// PUT /api/experiences/:experienceId
// ========================================
const updateExperience = async (req, res) => {
  try {
    const { experienceId } = req.params;

    const {
      title,
      organization,
      experience_type,
      location,
      description,
      skills_gained,
      start_date,
      end_date,
      status,
      evidence_url,
    } = req.body;

    if (
      !title?.trim() ||
      !organization?.trim() ||
      !experience_type ||
      !start_date ||
      !allowedTypes.includes(experience_type)
    ) {
      return res.status(400).json({
        message: "Please provide valid experience details.",
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid experience status.",
      });
    }

    const result = await pool.query(
      `UPDATE student_experiences
             SET
                title = $1,
                organization = $2,
                experience_type = $3,
                location = $4,
                description = $5,
                skills_gained = $6,
                start_date = $7,
                end_date = $8,
                status = $9,
                evidence_url = $10,
                updated_at = CURRENT_TIMESTAMP
             WHERE id = $11 AND user_id = $12
             RETURNING *`,
      [
        title.trim(),
        organization.trim(),
        experience_type,
        location || null,
        description || null,
        skills_gained || null,
        start_date,
        end_date || null,
        status,
        evidence_url || null,
        experienceId,
        req.user.id,
      ],
    );

    if (!result.rows.length) {
      return res.status(404).json({
        message: "Experience not found.",
      });
    }

    res.json({
      message: "Experience updated successfully.",
      experience: result.rows[0],
    });
  } catch (error) {
    console.error("Update experience error:", error);

    res.status(500).json({
      message: "Failed to update experience.",
    });
  }
};

// ========================================
// DELETE EXPERIENCE
// DELETE /api/experiences/:experienceId
// ========================================
const deleteExperience = async (req, res) => {
  try {
    const { experienceId } = req.params;

    const result = await pool.query(
      `DELETE FROM student_experiences
             WHERE id = $1 AND user_id = $2
             RETURNING id`,
      [experienceId, req.user.id],
    );

    if (!result.rows.length) {
      return res.status(404).json({
        message: "Experience not found.",
      });
    }

    res.json({
      message: "Experience deleted successfully.",
    });
  } catch (error) {
    console.error("Delete experience error:", error);

    res.status(500).json({
      message: "Failed to delete experience.",
    });
  }
};

module.exports = {
  getMyExperiences,
  addExperience,
  updateExperience,
  deleteExperience,
};

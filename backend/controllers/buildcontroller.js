const pool = require("../config/db");

// Allowed progress statuses
const allowedStatuses = ["not_started", "in_progress", "completed"];

// ========================================
// GET LEARNING RESOURCES FOR MY CAREER
// GET /api/build/resources
// ========================================
const getMyResources = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
          lr.*,
          s.name AS skill_name,
          COALESCE(slp.status, 'not_started') AS progress_status
       FROM learning_resources lr
       LEFT JOIN skills s ON lr.skill_id = s.id
       LEFT JOIN student_learning_progress slp
          ON slp.resource_id = lr.id
          AND slp.user_id = $1
       JOIN users u
          ON u.career_id = lr.career_id OR lr.career_id IS NULL
       WHERE u.id = $1
       ORDER BY lr.created_at DESC`,
      [req.user.id],
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Get resources error:", error);
    res.status(500).json({ message: "Failed to retrieve learning resources." });
  }
};

// ========================================
// GET PRACTICAL PROJECTS FOR MY CAREER
// GET /api/build/projects
// ========================================
const getMyProjects = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
          pp.*,
          s.name AS skill_name,
          COALESCE(slp.status, 'not_started') AS progress_status,
          slp.evidence_url
       FROM practical_projects pp
       LEFT JOIN skills s ON pp.skill_id = s.id
       LEFT JOIN student_learning_progress slp
          ON slp.project_id = pp.id
          AND slp.user_id = $1
       JOIN users u
          ON u.career_id = pp.career_id OR pp.career_id IS NULL
       WHERE u.id = $1
       ORDER BY pp.created_at DESC`,
      [req.user.id],
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Get projects error:", error);
    res.status(500).json({ message: "Failed to retrieve practical projects." });
  }
};

// ========================================
// GET MY LEARNING PROGRESS
// GET /api/build/progress
// ========================================
const getMyProgress = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
          slp.*,
          lr.title AS resource_title,
          pp.title AS project_title
       FROM student_learning_progress slp
       LEFT JOIN learning_resources lr ON slp.resource_id = lr.id
       LEFT JOIN practical_projects pp ON slp.project_id = pp.id
       WHERE slp.user_id = $1
       ORDER BY slp.updated_at DESC`,
      [req.user.id],
    );

    const progress = result.rows;

    res.json({
      total: progress.length,
      completed: progress.filter((item) => item.status === "completed").length,
      inProgress: progress.filter((item) => item.status === "in_progress")
        .length,
      notStarted: progress.filter((item) => item.status === "not_started")
        .length,
      items: progress,
    });
  } catch (error) {
    console.error("Get progress error:", error);
    res.status(500).json({ message: "Failed to retrieve learning progress." });
  }
};

// ========================================
// UPDATE RESOURCE PROGRESS
// PUT /api/build/resources/:resourceId/progress
// ========================================
const updateResourceProgress = async (req, res) => {
  try {
    const { resourceId } = req.params;
    const { status } = req.body;

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid progress status.",
      });
    }

    const resource = await pool.query(
      `SELECT id FROM learning_resources WHERE id = $1`,
      [resourceId],
    );

    if (!resource.rows.length) {
      return res.status(404).json({ message: "Learning resource not found." });
    }

    const result = await pool.query(
      `INSERT INTO student_learning_progress
          (user_id, resource_id, status, updated_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
       ON CONFLICT (user_id, resource_id)
       WHERE resource_id IS NOT NULL
       DO UPDATE SET
          status = EXCLUDED.status,
          updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [req.user.id, resourceId, status],
    );

    res.json({
      message: "Learning progress updated successfully.",
      progress: result.rows[0],
    });
  } catch (error) {
    console.error("Update resource progress error:", error);
    res.status(500).json({ message: "Failed to update resource progress." });
  }
};

// ========================================
// UPDATE PROJECT PROGRESS
// PUT /api/build/projects/:projectId/progress
// ========================================
const updateProjectProgress = async (req, res) => {
  try {
    const { projectId } = req.params;
    const { status, evidence_url } = req.body;

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid progress status.",
      });
    }

    const project = await pool.query(
      `SELECT id FROM practical_projects WHERE id = $1`,
      [projectId],
    );

    if (!project.rows.length) {
      return res.status(404).json({ message: "Practical project not found." });
    }

    const result = await pool.query(
      `INSERT INTO student_learning_progress
          (user_id, project_id, status, evidence_url, updated_at)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
       ON CONFLICT (user_id, project_id)
       WHERE project_id IS NOT NULL
       DO UPDATE SET
          status = EXCLUDED.status,
          evidence_url = EXCLUDED.evidence_url,
          updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [req.user.id, projectId, status, evidence_url || null],
    );

    res.json({
      message: "Project progress updated successfully.",
      progress: result.rows[0],
    });
  } catch (error) {
    console.error("Update project progress error:", error);
    res.status(500).json({ message: "Failed to update project progress." });
  }
};

module.exports = {
  getMyResources,
  getMyProjects,
  getMyProgress,
  updateResourceProgress,
  updateProjectProgress,
};

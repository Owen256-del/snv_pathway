const pool = require("../config/db");

// ==========================================
// SKILL ASSESSMENT CONFIGURATION
// ==========================================

const progressScores = {
  not_started: 0,
  learning: 25,
  practised: 60,
  independent: 100,
};

const getSuggestedLevel = (percentage) => {
  if (percentage >= 80) return "Expert";
  if (percentage >= 60) return "Advanced";
  if (percentage >= 40) return "Intermediate";
  return "Beginner";
};

// ==========================================
// GET STUDENT SKILLS
// ==========================================

const getStudentSkills = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
          skills.id,
          skills.name,
          skills.category,
          student_skills.level
       FROM student_skills
       JOIN skills ON student_skills.skill_id = skills.id
       WHERE student_skills.user_id = $1`,
      [req.user.id],
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Get student skills error:", error);
    res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

// ==========================================
// SAVE CURRENT SKILL (EXISTING FUNCTION)
// ==========================================

const currentSkills = async (req, res) => {
  try {
    const { skill_id, level } = req.body;
    const parsedSkillId = Number(skill_id);

    const allowedLevels = ["Beginner", "Intermediate", "Advanced", "Expert"];

    if (!Number.isInteger(parsedSkillId) || parsedSkillId <= 0) {
      return res.status(400).json({
        message: "A valid skill ID is required",
      });
    }

    if (level === "Not Acquired") {
      const result = await pool.query(
        `DELETE FROM student_skills
         WHERE user_id = $1 AND skill_id = $2
         RETURNING *`,
        [req.user.id, parsedSkillId],
      );

      return res.json({
        message: "Skill marked as not acquired",
        deleted: result.rowCount > 0,
      });
    }

    if (!allowedLevels.includes(level)) {
      return res.status(400).json({
        message: "Please provide a valid skill level",
      });
    }

    const existing = await pool.query(
      `UPDATE student_skills
       SET level = $1
       WHERE user_id = $2 AND skill_id = $3
       RETURNING *`,
      [level, req.user.id, parsedSkillId],
    );

    if (existing.rows.length > 0) {
      return res.json({
        message: "Skill level updated successfully",
        skill: existing.rows[0],
      });
    }

    const result = await pool.query(
      `INSERT INTO student_skills
        (user_id, skill_id, level)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [req.user.id, parsedSkillId, level],
    );

    return res.status(201).json({
      message: "Skill saved successfully",
      skill: result.rows[0],
    });
  } catch (error) {
    console.error("Save current skill error:", error);
    res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

// ==========================================
// GET SKILL GAP FOR A CAREER
// ==========================================

const getSkillGap = async (req, res) => {
  const careerId = Number(req.params.careerId);

  if (!Number.isInteger(careerId) || careerId <= 0) {
    return res.status(400).json({
      message: "A valid career ID is required.",
    });
  }

  try {
    const careerResult = await pool.query(
      `SELECT id, title FROM careers WHERE id = $1`,
      [careerId],
    );

    if (careerResult.rows.length === 0) {
      return res.status(404).json({
        message: "Career not found.",
      });
    }

    const results = await pool.query(
      `SELECT
          skills.id,
          skills.name,
          skills.category,
          career_skills.importance,
          student_skills.level
       FROM career_skills
       JOIN skills
          ON career_skills.skill_id = skills.id
       LEFT JOIN student_skills
          ON skills.id = student_skills.skill_id
          AND student_skills.user_id = $1
       WHERE career_skills.career_id = $2
       ORDER BY
          CASE career_skills.importance
            WHEN 'required' THEN 0
            WHEN 'High' THEN 1
            WHEN 'Medium' THEN 2
            WHEN 'Low' THEN 3
            ELSE 4
          END,
          skills.name ASC`,
      [req.user.id, careerId],
    );

    const skills = results.rows;

    const totalSkills = skills.length;

    const skillsHave = skills.filter((skill) => skill.level !== null).length;

    const skillsGap = totalSkills - skillsHave;

    const skillDetails = skills.map((skill) => ({
      id: skill.id,
      name: skill.name,
      category: skill.category,
      importance: skill.importance,
      level: skill.level,
      status: skill.level !== null ? "Have" : "Missing",
    }));

    return res.json({
      careerId,
      careerTitle: careerResult.rows[0].title,
      totalSkills,
      skillsHave,
      skillsGap,
      skills: skillDetails,
    });
  } catch (error) {
    console.error("Get skill gap error:", error);

    return res.status(500).json({
      message: "Failed to fetch skill gap.",
    });
  }
};

// ==========================================
// GET TOPICS FOR A PARTICULAR SKILL
// ==========================================

const getSkillTopics = async (req, res) => {
  try {
    const skillId = Number(req.params.skillId);

    if (!Number.isInteger(skillId) || skillId <= 0) {
      return res.status(400).json({
        message: "Invalid skill ID",
      });
    }

    const result = await pool.query(
      `SELECT
          st.id,
          st.skill_id,
          st.title,
          st.description,
          st.sort_order,
          COALESCE(sst.status, 'not_started') AS status,
          sst.evidence_note
       FROM skill_topics st
       LEFT JOIN student_skill_topics sst
         ON sst.skill_topic_id = st.id
         AND sst.user_id = $1
       WHERE st.skill_id = $2
       ORDER BY st.sort_order`,
      [req.user.id, skillId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "No topics found for this skill",
      });
    }

    res.json(result.rows);
  } catch (error) {
    console.error("Get skill topics error:", error);
    res.status(500).json({
      message: "Unable to retrieve skill topics",
    });
  }
};

// ==========================================
// SAVE OR UPDATE TOPIC PROGRESS
// ==========================================

const saveTopicProgress = async (req, res) => {
  try {
    const topicId = Number(req.params.topicId);
    const { status, evidence_note } = req.body;

    const allowedStatuses = [
      "not_started",
      "learning",
      "practised",
      "independent",
    ];

    if (!Number.isInteger(topicId) || topicId <= 0) {
      return res.status(400).json({
        message: "Invalid topic ID",
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid progress status",
      });
    }

    const result = await pool.query(
      `INSERT INTO student_skill_topics
        (user_id, skill_topic_id, status, evidence_note)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, skill_topic_id)
       DO UPDATE SET
         status = EXCLUDED.status,
         evidence_note = EXCLUDED.evidence_note,
         updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [req.user.id, topicId, status, evidence_note || null],
    );

    res.json({
      message: "Topic progress saved successfully",
      progress: result.rows[0],
    });
  } catch (error) {
    console.error("Save topic progress error:", error);
    res.status(500).json({
      message: "Unable to save topic progress",
    });
  }
};

// ==========================================
// GET COMPLETE SKILL ASSESSMENT
// ==========================================

const getSkillAssessment = async (req, res) => {
  try {
    const skillId = Number(req.params.skillId);

    if (!Number.isInteger(skillId) || skillId <= 0) {
      return res.status(400).json({
        message: "Invalid skill ID",
      });
    }

    const result = await pool.query(
      `SELECT
          s.id AS skill_id,
          s.name AS skill_name,
          st.id AS topic_id,
          st.title,
          st.description,
          st.sort_order,
          COALESCE(sst.status, 'not_started') AS status,
          sst.evidence_note
       FROM skills s
       JOIN skill_topics st ON st.skill_id = s.id
       LEFT JOIN student_skill_topics sst
         ON sst.skill_topic_id = st.id
         AND sst.user_id = $1
       WHERE s.id = $2
       ORDER BY st.sort_order`,
      [req.user.id, skillId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Skill or its topics were not found",
      });
    }

    const topics = result.rows.map((topic) => ({
      ...topic,
      progress: progressScores[topic.status],
    }));

    const totalTopics = topics.length;

    const totalProgress = topics.reduce(
      (sum, topic) => sum + topic.progress,
      0,
    );

    const percentage = Math.round(totalProgress / totalTopics);

    const completedTopics = topics.filter(
      (topic) => topic.status === "independent",
    ).length;

    const startedTopics = topics.filter(
      (topic) => topic.status !== "not_started",
    ).length;

    res.json({
      skillId,
      skillName: topics[0].skill_name,
      totalTopics,
      startedTopics,
      completedTopics,
      percentage,
      suggestedLevel: getSuggestedLevel(percentage),
      topics,
    });
  } catch (error) {
    console.error("Get skill assessment error:", error);
    res.status(500).json({
      message: "Unable to calculate skill assessment",
    });
  }
};

// ==========================================
// EXPORT ALL CONTROLLERS
// ==========================================

module.exports = {
  getStudentSkills,
  currentSkills,
  getSkillGap,
  getSkillTopics,
  saveTopicProgress,
  getSkillAssessment,
};

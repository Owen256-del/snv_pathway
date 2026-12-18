const pool = require("../config/db");

const getMyPathway = async (req, res) => {
  try {
    // 1. Get the student's selected career
    const studentId = req.user.id;

    const selectedCareerQuery = await pool.query(
      `
           SELECT
    careers.id AS career_id,
    careers.title AS career,
    careers.description
FROM users
JOIN careers
    ON users.career_id = careers.id
WHERE users.id = $1`,
      [studentId],
    );

    if (selectedCareerQuery.rows.length === 0) {
      return res.status(404).json({
        message: "No selected career found for the student",
      });
    }

    const career = selectedCareerQuery.rows[0];

    // 2. Get the career's required skills

    const skillsQuery = await pool.query(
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
     WHERE career_skills.career_id = $2`,
      [studentId, career.career_id],
    );

    const skills = skillsQuery.rows;

    const skillsWithStatus = skills.map((skill) => ({
      ...skill,
      status: skill.level !== null ? "have" : "missing",
    }));

    const skillsHave = skillsWithStatus.filter(
      (skill) => skill.status === "have",
    ).length;

    const skillsMissing = skillsWithStatus.filter(
      (skill) => skill.status === "missing",
    ).length;

    const opportunitiesQuery = await pool.query(
      `SELECT
        id,
        title,
        organization,
        description,
        type,
        location,
        country,
        deadline,
        url
     FROM opportunities
     WHERE career_id = $1
     ORDER BY deadline ASC NULLS LAST`,
      [career.career_id],
    );
    const opportunities = opportunitiesQuery.rows;

    const alumniQuery = await pool.query(
      `SELECT
        alumni.id,
        alumni.name,
        alumni.graduation_year,
        alumni.current_role AS currentrole,
        alumni.organization,
        alumni.country,
        alumni.bio,
        alumni.linkedin
     FROM alumni
     JOIN alumni_careers
        ON alumni.id = alumni_careers.alumni_id
     WHERE alumni_careers.career_id = $1
       AND alumni.archived_at IS NULL`,
      [career.career_id],
    );

    const alumni = alumniQuery.rows;

    res.json({
      career,
      skills: {
        totalRequired: skillsWithStatus.length,
        skillsHave,
        skillsMissing,
        details: skillsWithStatus,
      },
      opportunities,
      alumni,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to fetch pathway",
    });
  }
};

module.exports = {
  getMyPathway,
};

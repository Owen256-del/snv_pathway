const pool = require("../config/db");

const getProfile = async (req, res) => {
  try {
    const results = await pool.query(
      `SELECT
    users.id,
    users.name,
    users.email,
    users.role,
    users.field_id,
    users.career_goal,
    fields.name AS field
FROM users
LEFT JOIN fields ON users.field_id = fields.id
WHERE users.id = $1;`,
      [req.user.id],
    );

    if (results.rows.length === 0) {
      return res.status(404).json({
        message: "user not found",
      });
    }

    res.json(results.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to fetch profile",
    });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { field_id, career_goal } = req.body;

    if (field_id === undefined || field_id === null) {
      return res.status(400).json({
        message: "Please select a field of study",
      });
    }

    const parsedFieldId = Number(field_id);

    if (!Number.isInteger(parsedFieldId) || parsedFieldId <= 0) {
      return res.status(400).json({
        message: "A valid field ID is required",
      });
    }

    const fieldResult = await pool.query(
      "SELECT id FROM fields WHERE id = $1",
      [parsedFieldId],
    );

    if (fieldResult.rows.length === 0) {
      return res.status(404).json({
        message: "Field not found",
      });
    }

    const result = await pool.query(
      `UPDATE users
   SET field_id = $1,
       career_id = CASE
         WHEN career_id IN (
           SELECT id FROM careers WHERE field_id = $1
         )
         THEN career_id
         ELSE NULL
       END,
       career_goal = CASE
         WHEN career_id IN (
           SELECT id FROM careers WHERE field_id = $1
         )
         THEN COALESCE($2, career_goal)
         ELSE NULL
       END
   WHERE id = $3
   RETURNING id, name, email, role, field_id, career_id, career_goal`,
      [parsedFieldId, career_goal ?? null, req.user.id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.json({
      message: "Profile updated successfully",
      user: result.rows[0],
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to update profile",
    });
  }
};

const updateCareer = async (req, res) => {
  const client = await pool.connect();

  try {
    const { career_id } = req.body;
    const parsedCareerId = Number(career_id);

    if (!Number.isInteger(parsedCareerId) || parsedCareerId <= 0) {
      return res.status(400).json({
        message: "A valid career ID is required",
      });
    }

    await client.query("BEGIN");

    // Find the career and its actual field.
    const careerResult = await client.query(
      `SELECT
         careers.id,
         careers.title,
         careers.field_id,
         fields.name AS field
       FROM careers
       JOIN fields ON careers.field_id = fields.id
       WHERE careers.id = $1`,
      [parsedCareerId],
    );

    if (careerResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        message: "Career not found",
      });
    }

    const career = careerResult.rows[0];

    // Update the career AND its associated field together.
    const result = await client.query(
      `UPDATE users
       SET career_id = $1,
           field_id = $2,
           career_goal = $3
       WHERE id = $4
       RETURNING id, name, email, role, field_id, career_id, career_goal`,
      [career.id, career.field_id, career.title, req.user.id],
    );

    if (result.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        message: "User not found",
      });
    }

    await client.query("COMMIT");

    return res.status(200).json({
      message: "Career and field updated successfully",
      user: {
        ...result.rows[0],
        field: career.field,
        career_title: career.title,
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Update career error:", error);

    return res.status(500).json({
      message: "Failed to select career",
    });
  } finally {
    client.release();
  }
};

const getMyCareer = async (req, res) => {
  try {
    const results = await pool.query(
      `  SELECT careers.id, careers.title, careers.description FROM users JOIN careers ON users.career_id = careers.id
      WHERE users.id = $1 `,
      [req.user.id],
    );
    if (results.rows.length === 0) {
      return res.status(404).json({
        message: "No career selected",
      });
    }
    res.json(results.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "couldn't fetch user career",
    });
  }
};

module.exports = { getProfile, updateProfile, updateCareer, getMyCareer };

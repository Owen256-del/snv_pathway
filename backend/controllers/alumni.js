const pool = require("../config/db");

const getAlumniByCareer = async (req, res) => {
  try {
    const { careerId } = req.params;
    const results = await pool.query(
      `
            SELECT alumni.id, alumni.name, alumni.graduation_year,
                   alumni.current_role AS currentrole, alumni.organization,
                   alumni.country, alumni.bio, alumni.mentorship_available
            FROM alumni 
            JOIN alumni_careers ON alumni.id= alumni_careers.alumni_id
            JOIN careers ON  alumni_careers.career_id = careers.id
            WHERE careers.id = $1
              AND alumni.archived_at IS NULL`,
      [careerId],
    );
    if (results.rows.length === 0) {
      return res.status(404).json({
        message: "No Alumni available at the moment",
      });
    }
    res.json(results.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to fetch alumni by career",
    });
  }
};

const getAlumniById = async (req, res) => {
  try {
    const { alumniId } = req.params;
    const results = await pool.query(
      `SELECT * FROM alumni WHERE alumni.id = $1 AND archived_at IS NULL`,
      [alumniId],
    );
    if (results.rows.length === 0) {
      return res.status(404).json({
        message: "Alumni not found",
      });
    }
    res.json(results.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json("Server error:Failed to find alumni by id");
  }
};


const getMyAlumniProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT *
       FROM alumni
       WHERE user_id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Alumni profile not found. Please contact the administrator."
      });
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to fetch alumni profile"
    });
  }
};

const updateMyAlumniProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      graduation_year,
      currentrole,
      organization,
      country,
      bio,
      linkedin,
      mentorship_available
    } = req.body;

    if (
      mentorship_available !== undefined &&
      typeof mentorship_available !== "boolean"
    ) {
      return res.status(400).json({
        message: "Mentorship availability must be a boolean value.",
      });
    }

    if (linkedin) {
      let linkedInUrl;
      try {
        linkedInUrl = new URL(linkedin);
      } catch {
        return res.status(400).json({
          message: "LinkedIn profile must be a valid HTTP or HTTPS URL.",
        });
      }

      if (!["http:", "https:"].includes(linkedInUrl.protocol)) {
        return res.status(400).json({
          message: "LinkedIn profile must be a valid HTTP or HTTPS URL.",
        });
      }
    }

    const result = await pool.query(
      `UPDATE alumni
       SET graduation_year = CASE WHEN $1 THEN $2 ELSE graduation_year END,
           current_role = CASE WHEN $3 THEN $4 ELSE current_role END,
           organization = CASE WHEN $5 THEN $6 ELSE organization END,
           country = CASE WHEN $7 THEN $8 ELSE country END,
           bio = CASE WHEN $9 THEN $10 ELSE bio END,
           linkedin = CASE WHEN $11 THEN $12 ELSE linkedin END,
           mentorship_available = CASE WHEN $13 THEN $14 ELSE mentorship_available END
       WHERE user_id = $15
       RETURNING *`,
      [
        Object.prototype.hasOwnProperty.call(req.body, "graduation_year"),
        graduation_year ?? null,
        Object.prototype.hasOwnProperty.call(req.body, "currentrole"),
        currentrole ?? null,
        Object.prototype.hasOwnProperty.call(req.body, "organization"),
        organization ?? null,
        Object.prototype.hasOwnProperty.call(req.body, "country"),
        country ?? null,
        Object.prototype.hasOwnProperty.call(req.body, "bio"),
        bio ?? null,
        Object.prototype.hasOwnProperty.call(req.body, "linkedin"),
        linkedin ?? null,
        Object.prototype.hasOwnProperty.call(req.body, "mentorship_available"),
        mentorship_available ?? null,
        userId
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Alumni profile not found. Please contact the administrator."
      });
    }

    res.status(200).json({
      message: "Alumni profile updated successfully",
      profile: result.rows[0]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to update alumni profile"
    });
  }
};


module.exports = {
  getAlumniById,
  getAlumniByCareer,
  getMyAlumniProfile,
  updateMyAlumniProfile
};

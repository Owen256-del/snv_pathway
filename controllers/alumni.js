const pool = require("../config/db");

const getAlumniByCareer = async (req, res) => {
  try {
    const { careerId } = req.params;
    const results = await pool.query(
      `
            SELECT alumni.id , alumni.name, alumni.graduation_year, alumni.currentrole, alumni.organization, alumni.country, alumni.bio 
            FROM alumni 
            JOIN alumni_careers ON alumni.id= alumni_careers.alumni_id
            JOIN careers ON  alumni_careers.career_id = careers.id
            WHERE careers.id = $1`,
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
      `SELECT * FROM alumni WHERE alumni.id = $1`,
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
      linkedin
    } = req.body;

    const result = await pool.query(
      `UPDATE alumni
       SET graduation_year = COALESCE($1, graduation_year),
           currentrole = COALESCE($2, currentrole),
           organization = COALESCE($3, organization),
           country = COALESCE($4, country),
           bio = COALESCE($5, bio),
           linkedin = COALESCE($6, linkedin)
       WHERE user_id = $7
       RETURNING *`,
      [
        graduation_year ?? null,
        currentrole ?? null,
        organization ?? null,
        country ?? null,
        bio ?? null,
        linkedin ?? null,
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

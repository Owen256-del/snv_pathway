const pool = require("../config/db");

const getFields = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, name, description
      FROM fields
      ORDER BY name;
    `);

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to fetch fields",
    });
  }
};

module.exports = { getFields };

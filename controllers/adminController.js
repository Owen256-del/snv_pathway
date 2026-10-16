const pool = require("../config/db");

const promoteToAlumni = async (req, res) => {
  const { userId } = req.params;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Find and lock the user's account
    const userResult = await client.query(
      `SELECT id, name, role
       FROM users
       WHERE id = $1
       FOR UPDATE`,
      [userId],
    );

    if (userResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        message: "User not found.",
      });
    }

    const user = userResult.rows[0];

    if (user.role === "admin") {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: "An admin cannot be promoted to alumni.",
      });
    }

    // Check whether an alumni profile already exists
    const profileResult = await client.query(
      `SELECT id FROM alumni WHERE user_id = $1`,
      [user.id],
    );

    // Update role
    await client.query(`UPDATE users SET role = 'alumni' WHERE id = $1`, [
      user.id,
    ]);

    // Create the profile only if it doesn't already exist
    if (profileResult.rows.length === 0) {
      await client.query(
        `INSERT INTO alumni (name, user_id)
         VALUES ($1, $2)`,
        [user.name, user.id],
      );
    }

    await client.query("COMMIT");

    return res.status(200).json({
      message: "User successfully promoted to alumni.",
      userId: user.id,
      name: user.name,
      profileCreated: profileResult.rows.length === 0,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Promotion error:", error);

    return res.status(500).json({
      message: "Failed to promote user.",
    });
  } finally {
    client.release();
  }
};

module.exports = { promoteToAlumni };

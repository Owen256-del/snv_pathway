const pool = require("../config/db");

const validRoles = ["student", "alumni", "admin", "superadmin"];
const opportunityFields = [
  "title",
  "organization",
  "description",
  "type",
  "location",
  "country",
  "deadline",
  "url",
  "career_id",
];

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function readCareerInput(body) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const fieldId = parseId(body.field_id);

  if (!title || title.length > 150 || !fieldId) {
    return { error: "A title and valid field ID are required." };
  }
  if (
    body.description !== undefined &&
    body.description !== null &&
    typeof body.description !== "string"
  ) {
    return { error: "Description must be a string or null." };
  }

  return {
    value: {
      title,
      description:
        typeof body.description === "string" && body.description.trim()
          ? body.description.trim()
          : null,
      fieldId,
    },
  };
}

function readOpportunityInput(body) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title || title.length > 200) {
    return { error: "An opportunity title of at most 200 characters is required." };
  }

  const value = { title };
  for (const field of opportunityFields) {
    if (field === "title" || field === "career_id") continue;
    const input = body[field];
    if (input !== undefined && input !== null && typeof input !== "string") {
      return { error: `${field} must be a string.` };
    }
    value[field] = input && input.trim() ? input.trim() : null;
  }

  const fieldLimits = {
    organization: 150,
    type: 50,
    location: 100,
    country: 100,
  };
  for (const [field, maximum] of Object.entries(fieldLimits)) {
    if (value[field] && value[field].length > maximum) {
      return { error: `${field} must be at most ${maximum} characters.` };
    }
  }

  if (body.career_id === undefined || body.career_id === null) {
    value.career_id = null;
  } else {
    value.career_id = parseId(body.career_id);
    if (!value.career_id) {
      return { error: "Career ID must be a positive integer or null." };
    }
  }

  if (value.deadline) {
    const parsedDate = new Date(`${value.deadline}T00:00:00.000Z`);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(value.deadline) ||
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== value.deadline
    ) {
      return { error: "Deadline must be a valid YYYY-MM-DD date." };
    }
  }

  if (value.url) {
    try {
      const parsedUrl = new URL(value.url);
      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        return { error: "Opportunity URL must use HTTP or HTTPS." };
      }
    } catch {
      return { error: "Opportunity URL must be a valid URL." };
    }
  }

  return { value };
}

async function careerFieldExists(fieldId) {
  const result = await pool.query("SELECT id FROM fields WHERE id = $1", [
    fieldId,
  ]);
  return result.rows.length > 0;
}

async function opportunityCareerExists(careerId) {
  if (careerId === null) return true;
  const result = await pool.query("SELECT id FROM careers WHERE id = $1", [
    careerId,
  ]);
  return result.rows.length > 0;
}

const getDashboardStats = async (req, res) => {
  try {
    const [summary, careers, skills] = await Promise.all([
      pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE LOWER(role) = 'student')::int AS "totalStudents",
           COUNT(*) FILTER (WHERE LOWER(role) IN ('admin', 'superadmin'))::int AS "totalAdmins",
           (SELECT COUNT(*)::int FROM alumni WHERE archived_at IS NULL) AS "totalAlumni",
           (SELECT COUNT(*)::int FROM fields) AS "totalFields",
           (SELECT COUNT(*)::int FROM careers) AS "totalCareers",
           (SELECT COUNT(*)::int FROM skills) AS "totalSkills",
           (SELECT COUNT(*)::int FROM practical_projects) AS "totalProjects",
           (SELECT COUNT(*)::int FROM learning_resources) AS "totalResources",
           (SELECT COUNT(*)::int FROM opportunities) AS "totalOpportunities"
         FROM users`,
      ),
      pool.query(
        `SELECT
           c.id,
           c.title,
           f.name AS field,
           COUNT(DISTINCT u.id)::int AS "studentCount",
           COUNT(DISTINCT cs.skill_id)::int AS "requiredSkillCount",
           COUNT(DISTINCT o.id)::int AS "opportunityCount"
         FROM careers c
         LEFT JOIN fields f ON f.id = c.field_id
         LEFT JOIN users u
           ON u.career_id = c.id
           AND LOWER(u.role) = 'student'
         LEFT JOIN career_skills cs ON cs.career_id = c.id
         LEFT JOIN opportunities o ON o.career_id = c.id
         GROUP BY c.id, c.title, f.name
         ORDER BY c.title`,
      ),
      pool.query(
        `SELECT
           s.id,
           s.name,
           s.category,
           COUNT(DISTINCT u.id)::int AS "studentsAssessed"
         FROM skills s
         LEFT JOIN student_skills ss ON ss.skill_id = s.id
         LEFT JOIN users u
           ON u.id = ss.user_id
           AND LOWER(u.role) = 'student'
         GROUP BY s.id, s.name, s.category
         ORDER BY s.name`,
      ),
    ]);

    res.json({
      summary: summary.rows[0],
      careers: careers.rows,
      skills: skills.rows,
    });
  } catch (error) {
    console.error("Get admin dashboard stats error:", error);
    res.status(500).json({ message: "Failed to fetch dashboard statistics." });
  }
};

const getUsers = async (req, res) => {
  try {
    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";
    const role =
      typeof req.query.role === "string" ? req.query.role.trim().toLowerCase() : "";

    if (role && !validRoles.includes(role)) {
      return res.status(400).json({
        message: "Role must be student, alumni, admin, or superadmin.",
      });
    }

    const result = await pool.query(
      `SELECT
         u.id,
         u.name,
         u.email,
         u.role,
         u.field_id,
         f.name AS field,
         u.career_id,
         c.title AS career,
         u.career_goal,
         EXISTS (
           SELECT 1 FROM alumni a WHERE a.user_id = u.id
         ) AS "hasAlumniProfile",
         COALESCE((
           SELECT a.archived_at IS NOT NULL
           FROM alumni a
           WHERE a.user_id = u.id
         ), FALSE) AS "isAlumniArchived",
         u.created_at
       FROM users u
       LEFT JOIN fields f ON f.id = u.field_id
       LEFT JOIN careers c ON c.id = u.career_id
       WHERE ($1 = '' OR u.name ILIKE $2 OR u.email ILIKE $2)
         AND ($3 = '' OR LOWER(u.role) = $3)
       ORDER BY u.created_at DESC, u.id DESC`,
      [search, `%${search}%`, role],
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Get admin users error:", error);
    res.status(500).json({ message: "Failed to fetch users." });
  }
};

const getMentorships = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         mr.id,
         mr.status,
         mr.created_at,
         a.name AS alumni_name,
         a.current_role AS alumni_current_role,
         a.organization AS alumni_organization,
         a.archived_at IS NOT NULL AS alumni_archived,
         student.name AS student_name,
         career.title AS student_career
       FROM mentorship_requests mr
       JOIN alumni a ON a.id = mr.alumni_id
       JOIN users student ON student.id = mr.student_id
       LEFT JOIN careers career ON career.id = student.career_id
       ORDER BY mr.created_at DESC, mr.id DESC`,
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Get admin mentorships error:", error);
    res.status(500).json({ message: "Failed to fetch mentorship connections." });
  }
};

const getAdminAlumni = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         a.id,
         a.name,
         a.current_role,
         a.organization,
         a.archived_at,
         u.email AS account_email,
         u.role AS account_role,
         f.name AS field,
         COUNT(DISTINCT mr.student_id)
           FILTER (WHERE LOWER(mr.status) = 'accepted')::int AS active_mentorships
       FROM alumni a
       LEFT JOIN users u ON u.id = a.user_id
       LEFT JOIN fields f ON f.id = a.field_id
       LEFT JOIN mentorship_requests mr ON mr.alumni_id = a.id
       GROUP BY a.id, u.email, u.role, f.name
       ORDER BY a.name, a.id`,
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Get admin alumni error:", error);
    res.status(500).json({ message: "Failed to fetch alumni profiles." });
  }
};

const setAlumniArchived = async (req, res, archived) => {
  const alumniId = parseId(req.params.alumniId);
  if (!alumniId) {
    return res.status(400).json({ message: "A valid alumni profile ID is required." });
  }

  try {
    const result = await pool.query(
      `UPDATE alumni AS a
       SET archived_at = CASE
         WHEN $2 THEN COALESCE(a.archived_at, CURRENT_TIMESTAMP)
         ELSE NULL
       END
       WHERE a.id = $1
         AND ($2 OR a.archived_at IS NOT NULL)
       RETURNING a.id, a.archived_at`,
      [alumniId, archived],
    );

    if (!result.rows.length) {
      const profile = await pool.query(
        "SELECT archived_at FROM alumni WHERE id = $1",
        [alumniId],
      );
      if (!profile.rows.length) {
        return res.status(404).json({ message: "Alumni profile not found." });
      }

      return res.status(409).json({
        message: archived
          ? "This alumni profile is already archived."
          : "This alumni profile is not archived.",
      });
    }

    return res.json({
      message: archived
        ? "Alumni profile archived. Existing mentorships and account data were preserved."
        : "Alumni profile restored.",
      alumniId,
      archived: result.rows[0].archived_at !== null,
    });
  } catch (error) {
    console.error(`${archived ? "Archive" : "Restore"} alumni error:`, error);
    return res.status(500).json({
      message: `Failed to ${archived ? "archive" : "restore"} alumni profile.`,
    });
  }
};

const archiveAlumni = (req, res) => setAlumniArchived(req, res, true);
const restoreAlumni = (req, res) => setAlumniArchived(req, res, false);

const updateUser = async (req, res) => {
  const userId = parseId(req.params.userId);
  const body = req.body || {};
  if (!userId) {
    return res.status(400).json({ message: "A valid user ID is required." });
  }

  const updates = [];
  const values = [];
  if (Object.hasOwn(body, "name")) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 100) {
      return res.status(400).json({
        message: "Name must be between 1 and 100 characters.",
      });
    }
    values.push(name);
    updates.push(`name = $${values.length}`);
  }

  if (Object.hasOwn(body, "email")) {
    const email =
      typeof body.email === "string" ? body.email.trim() : "";
    if (
      email.length > 150 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return res.status(400).json({ message: "A valid email is required." });
    }
    values.push(email);
    updates.push(`email = $${values.length}`);
  }

  if (!updates.length) {
    return res.status(400).json({
      message: "Provide a name or email to update.",
    });
  }

  values.push(userId);

  const client = await pool.connect();
  let transactionStarted = false;
  try {
    await client.query("BEGIN");
    transactionStarted = true;
    const result = await client.query(
      `UPDATE users
       SET ${updates.join(", ")}
       WHERE id = $${values.length}
       RETURNING id, name, email, role, field_id, career_id, career_goal, created_at`,
      values,
    );

    if (!result.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(404).json({ message: "User not found." });
    }

    if (Object.hasOwn(body, "name")) {
      await client.query("UPDATE alumni SET name = $1 WHERE user_id = $2", [
        result.rows[0].name,
        userId,
      ]);
    }

    await client.query("COMMIT");
    transactionStarted = false;
    res.json({ message: "User updated successfully.", user: result.rows[0] });
  } catch (error) {
    if (transactionStarted) await client.query("ROLLBACK");
    if (error.code === "23505") {
      return res.status(409).json({ message: "That email is already in use." });
    }
    console.error("Update admin user error:", error);
    res.status(500).json({ message: "Failed to update user." });
  } finally {
    client.release();
  }
};

const getCareers = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         c.id,
         c.title,
         c.description,
         c.field_id,
         f.name AS field
       FROM careers c
       LEFT JOIN fields f ON f.id = c.field_id
       ORDER BY c.title`,
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Get admin careers error:", error);
    res.status(500).json({ message: "Failed to fetch careers." });
  }
};

const createCareer = async (req, res) => {
  const input = readCareerInput(req.body || {});
  if (input.error) return res.status(400).json({ message: input.error });

  try {
    if (!(await careerFieldExists(input.value.fieldId))) {
      return res.status(404).json({ message: "Field not found." });
    }

    const result = await pool.query(
      `INSERT INTO careers (title, description, field_id)
       VALUES ($1, $2, $3)
       RETURNING id, title, description, field_id`,
      [input.value.title, input.value.description, input.value.fieldId],
    );
    res.status(201).json({
      message: "Career created successfully.",
      career: result.rows[0],
    });
  } catch (error) {
    console.error("Create career error:", error);
    res.status(500).json({ message: "Failed to create career." });
  }
};

const updateCareer = async (req, res) => {
  const careerId = parseId(req.params.careerId);
  if (!careerId) {
    return res.status(400).json({ message: "A valid career ID is required." });
  }

  const input = readCareerInput(req.body || {});
  if (input.error) return res.status(400).json({ message: input.error });

  const client = await pool.connect();
  let transactionStarted = false;
  try {
    const fieldResult = await client.query(
      "SELECT id FROM fields WHERE id = $1",
      [input.value.fieldId],
    );
    if (!fieldResult.rows.length) {
      return res.status(404).json({ message: "Field not found." });
    }

    await client.query("BEGIN");
    transactionStarted = true;
    const result = await client.query(
      `UPDATE careers
       SET title = $1, description = $2, field_id = $3
       WHERE id = $4
       RETURNING id, title, description, field_id`,
      [
        input.value.title,
        input.value.description,
        input.value.fieldId,
        careerId,
      ],
    );

    if (!result.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(404).json({ message: "Career not found." });
    }

    await client.query(
      `UPDATE users
       SET field_id = $1, career_goal = $2
       WHERE career_id = $3`,
      [input.value.fieldId, input.value.title, careerId],
    );
    await client.query("COMMIT");
    transactionStarted = false;
    res.json({ message: "Career updated successfully.", career: result.rows[0] });
  } catch (error) {
    if (transactionStarted) await client.query("ROLLBACK");
    console.error("Update career error:", error);
    res.status(500).json({ message: "Failed to update career." });
  } finally {
    client.release();
  }
};

const deleteCareer = async (req, res) => {
  const careerId = parseId(req.params.careerId);
  if (!careerId) {
    return res.status(400).json({ message: "A valid career ID is required." });
  }

  try {
    const result = await pool.query(
      "DELETE FROM careers WHERE id = $1 RETURNING id",
      [careerId],
    );
    if (!result.rows.length) {
      return res.status(404).json({ message: "Career not found." });
    }
    res.json({ message: "Career deleted successfully." });
  } catch (error) {
    if (error.code === "23503") {
      return res.status(409).json({
        message: "Career is assigned to users or opportunities and cannot be deleted.",
      });
    }
    console.error("Delete career error:", error);
    res.status(500).json({ message: "Failed to delete career." });
  }
};

const getOpportunities = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         o.id,
         o.title,
         o.organization,
         o.description,
         o.type,
         o.location,
         o.country,
         o.deadline,
         o.url,
         o.career_id,
         c.title AS career
       FROM opportunities o
       LEFT JOIN careers c ON c.id = o.career_id
       ORDER BY o.deadline ASC NULLS LAST, o.id DESC`,
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Get admin opportunities error:", error);
    res.status(500).json({ message: "Failed to fetch opportunities." });
  }
};

const createOpportunity = async (req, res) => {
  const input = readOpportunityInput(req.body || {});
  if (input.error) return res.status(400).json({ message: input.error });

  try {
    if (!(await opportunityCareerExists(input.value.career_id))) {
      return res.status(404).json({ message: "Career not found." });
    }

    const values = opportunityFields.map((field) => input.value[field] ?? null);
    const result = await pool.query(
      `INSERT INTO opportunities (
         ${opportunityFields.join(", ")}
       )
       VALUES (${opportunityFields.map((_, index) => `$${index + 1}`).join(", ")})
       RETURNING *`,
      values,
    );
    res.status(201).json({
      message: "Opportunity created successfully.",
      opportunity: result.rows[0],
    });
  } catch (error) {
    console.error("Create opportunity error:", error);
    res.status(500).json({ message: "Failed to create opportunity." });
  }
};

const updateOpportunity = async (req, res) => {
  const opportunityId = parseId(req.params.opportunityId);
  if (!opportunityId) {
    return res
      .status(400)
      .json({ message: "A valid opportunity ID is required." });
  }

  const input = readOpportunityInput(req.body || {});
  if (input.error) return res.status(400).json({ message: input.error });

  try {
    if (!(await opportunityCareerExists(input.value.career_id))) {
      return res.status(404).json({ message: "Career not found." });
    }

    const values = opportunityFields.map((field) => input.value[field] ?? null);
    values.push(opportunityId);
    const assignments = opportunityFields
      .map((field, index) => `${field} = $${index + 1}`)
      .join(", ");
    const result = await pool.query(
      `UPDATE opportunities
       SET ${assignments}
       WHERE id = $${values.length}
       RETURNING *`,
      values,
    );
    if (!result.rows.length) {
      return res.status(404).json({ message: "Opportunity not found." });
    }
    res.json({
      message: "Opportunity updated successfully.",
      opportunity: result.rows[0],
    });
  } catch (error) {
    console.error("Update opportunity error:", error);
    res.status(500).json({ message: "Failed to update opportunity." });
  }
};

const deleteOpportunity = async (req, res) => {
  const opportunityId = parseId(req.params.opportunityId);
  if (!opportunityId) {
    return res
      .status(400)
      .json({ message: "A valid opportunity ID is required." });
  }

  try {
    const result = await pool.query(
      "DELETE FROM opportunities WHERE id = $1 RETURNING id",
      [opportunityId],
    );
    if (!result.rows.length) {
      return res.status(404).json({ message: "Opportunity not found." });
    }
    res.json({ message: "Opportunity deleted successfully." });
  } catch (error) {
    console.error("Delete opportunity error:", error);
    res.status(500).json({ message: "Failed to delete opportunity." });
  }
};

async function ensureAlumniProfile(client, user) {
  let profile = await client.query(
    "SELECT id FROM alumni WHERE user_id = $1",
    [user.id],
  );

  let profileCreated = false;
  let alumniId;
  if (profile.rows.length) {
    alumniId = profile.rows[0].id;
  } else {
    profile = await client.query(
      `INSERT INTO alumni (name, user_id, field_id)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [user.name, user.id, user.field_id],
    );
    alumniId = profile.rows[0].id;
    profileCreated = true;
  }

  if (user.career_id) {
    await client.query(
      `INSERT INTO alumni_careers (alumni_id, career_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [alumniId, user.career_id],
    );
  }

  return { alumniId, profileCreated };
}

const promoteToAdmin = async (req, res) => {
  const userId = parseId(req.params.userId);
  if (!userId) {
    return res.status(400).json({ message: "A valid user ID is required." });
  }

  const client = await pool.connect();
  let transactionStarted = false;
  try {
    await client.query("BEGIN");
    transactionStarted = true;
    const userResult = await client.query(
      `SELECT id, name, role
       FROM users
       WHERE id = $1
       FOR UPDATE`,
      [userId],
    );

    if (!userResult.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(404).json({ message: "User not found." });
    }

    const user = userResult.rows[0];
    if (!["student", "alumni"].includes(String(user.role).toLowerCase())) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(409).json({
        message: "Only student or alumni accounts can be promoted to admin.",
      });
    }

    const result = await client.query(
      `UPDATE users
       SET role = 'admin'
       WHERE id = $1
       RETURNING id, name, role`,
      [userId],
    );
    await client.query("COMMIT");
    transactionStarted = false;
    return res.json({
      message: "User promoted to admin successfully.",
      user: result.rows[0],
    });
  } catch (error) {
    if (transactionStarted) await client.query("ROLLBACK");
    console.error("Promote user to admin error:", error);
    return res.status(500).json({ message: "Failed to promote user to admin." });
  } finally {
    client.release();
  }
};

const demoteAdmin = async (req, res) => {
  const userId = parseId(req.params.userId);
  if (!userId) {
    return res.status(400).json({ message: "A valid user ID is required." });
  }

  const targetRole =
    typeof req.body?.target_role === "string"
      ? req.body.target_role.trim().toLowerCase()
      : "";
  if (!["student", "alumni"].includes(targetRole)) {
    return res.status(400).json({
      message: "Choose student or alumni as the account's new role.",
    });
  }

  if (String(req.user.id) === String(userId)) {
    return res.status(400).json({ message: "You cannot demote your own account." });
  }

  const client = await pool.connect();
  let transactionStarted = false;
  try {
    await client.query("BEGIN");
    transactionStarted = true;
    const userResult = await client.query(
      `SELECT id, name, role, field_id, career_id
       FROM users
       WHERE id = $1
       FOR UPDATE`,
      [userId],
    );

    if (!userResult.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(404).json({ message: "User not found." });
    }

    const user = userResult.rows[0];
    if (String(user.role).toLowerCase() !== "admin") {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(409).json({
        message: "Only regular admin accounts can be demoted.",
      });
    }

    if (targetRole === "student") {
      const alumniProfile = await client.query(
        "SELECT id FROM alumni WHERE user_id = $1",
        [userId],
      );
      if (alumniProfile.rows.length) {
        await client.query("ROLLBACK");
        transactionStarted = false;
        return res.status(409).json({
          message: "This account has an alumni profile. Demote it to alumni to preserve that profile.",
        });
      }
    }

    await client.query("UPDATE users SET role = $1 WHERE id = $2", [
      targetRole,
      userId,
    ]);

    let profileCreated = false;
    if (targetRole === "alumni") {
      ({ profileCreated } = await ensureAlumniProfile(client, user));
    }

    await client.query("COMMIT");
    transactionStarted = false;
    return res.json({
      message: `Admin access removed. User is now ${targetRole}.`,
      userId: user.id,
      name: user.name,
      role: targetRole,
      profileCreated,
    });
  } catch (error) {
    if (transactionStarted) await client.query("ROLLBACK");
    console.error("Demote admin error:", error);
    return res.status(500).json({ message: "Failed to remove admin access." });
  } finally {
    client.release();
  }
};

const promoteToAlumni = async (req, res) => {
  const userId = parseId(req.params.userId);
  if (!userId) {
    return res.status(400).json({ message: "A valid user ID is required." });
  }

  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const userResult = await client.query(
      `SELECT id, name, role, field_id, career_id
       FROM users
       WHERE id = $1
       FOR UPDATE`,
      [userId],
    );

    if (userResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(404).json({ message: "User not found." });
    }

    const user = userResult.rows[0];
    if (["admin", "superadmin"].includes(String(user.role).toLowerCase())) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(400).json({
        message: "Admin accounts cannot be promoted to alumni.",
      });
    }

    await client.query("UPDATE users SET role = 'alumni' WHERE id = $1", [
      user.id,
    ]);

    const { profileCreated } = await ensureAlumniProfile(client, user);

    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(200).json({
      message: "User successfully promoted to alumni.",
      userId: user.id,
      name: user.name,
      profileCreated,
    });
  } catch (error) {
    if (transactionStarted) await client.query("ROLLBACK");
    console.error("Promotion error:", error);
    return res.status(500).json({ message: "Failed to promote user." });
  } finally {
    client.release();
  }
};

module.exports = {
  getDashboardStats,
  getUsers,
  getMentorships,
  getAdminAlumni,
  archiveAlumni,
  restoreAlumni,
  updateUser,
  getCareers,
  createCareer,
  updateCareer,
  deleteCareer,
  getOpportunities,
  createOpportunity,
  updateOpportunity,
  deleteOpportunity,
  promoteToAlumni,
  promoteToAdmin,
  demoteAdmin,
};

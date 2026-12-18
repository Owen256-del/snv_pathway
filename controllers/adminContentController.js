const pool = require("../config/db");

const difficulties = ["Beginner", "Intermediate", "Advanced"];
const importanceLevels = ["required", "High", "Medium", "Low"];

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function readText(body, field, maximum, required = false) {
  const input = body[field];
  if ((input === undefined || input === null) && !required) {
    return { value: null };
  }
  if (typeof input !== "string") {
    return { error: `${field} must be a string.` };
  }

  const value = input.trim();
  if (required && !value) {
    return { error: `${field} is required.` };
  }
  if (value.length > maximum) {
    return { error: `${field} must be at most ${maximum} characters.` };
  }
  return { value: value || null };
}

function readOptionalId(value, field) {
  if (value === undefined || value === null || value === "") {
    return { value: null };
  }
  const id = parseId(value);
  return id ? { value: id } : { error: `${field} must be a positive integer or null.` };
}

function readFieldInput(body) {
  const name = readText(body, "name", 100, true);
  const description = readText(body, "description", 10000);
  if (name.error || description.error) {
    return { error: name.error || description.error };
  }
  return { value: { name: name.value, description: description.value } };
}

function readSkillInput(body) {
  const name = readText(body, "name", 100, true);
  const category = readText(body, "category", 100);
  if (name.error || category.error) {
    return { error: name.error || category.error };
  }
  return { value: { name: name.value, category: category.value } };
}

function readActivityInput(body, kind) {
  const title = readText(body, "title", 255, true);
  const description = readText(body, "description", 10000);
  const careerId = readOptionalId(body.career_id, "career_id");
  const skillId = readOptionalId(body.skill_id, "skill_id");
  if (title.error || description.error || careerId.error || skillId.error) {
    return {
      error:
        title.error ||
        description.error ||
        careerId.error ||
        skillId.error,
    };
  }

  const value = {
    title: title.value,
    description: description.value,
    career_id: careerId.value,
    skill_id: skillId.value,
  };

  if (kind === "project") {
    const instructions = readText(body, "instructions", 10000);
    const difficulty = body.difficulty || "Beginner";
    if (instructions.error) return { error: instructions.error };
    if (!difficulties.includes(difficulty)) {
      return { error: "difficulty must be Beginner, Intermediate, or Advanced." };
    }
    value.instructions = instructions.value;
    value.difficulty = difficulty;
  } else {
    const resourceType = readText(body, "resource_type", 50, true);
    const url = readText(body, "url", 2000);
    if (resourceType.error || url.error) {
      return { error: resourceType.error || url.error };
    }
    if (url.value) {
      try {
        const parsed = new URL(url.value);
        if (!["http:", "https:"].includes(parsed.protocol)) {
          return { error: "url must use HTTP or HTTPS." };
        }
      } catch {
        return { error: "url must be a valid URL." };
      }
    }
    value.resource_type = resourceType.value;
    value.url = url.value;
  }

  return { value };
}

async function relationExists(table, id) {
  if (id === null) return true;
  const result = await pool.query(`SELECT id FROM ${table} WHERE id = $1`, [id]);
  return result.rows.length > 0;
}

const getFields = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, name, description FROM fields ORDER BY name",
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Get admin fields error:", error);
    res.status(500).json({ message: "Failed to fetch fields." });
  }
};

const createField = async (req, res) => {
  const input = readFieldInput(req.body || {});
  if (input.error) return res.status(400).json({ message: input.error });

  try {
    const result = await pool.query(
      `INSERT INTO fields (name, description)
       VALUES ($1, $2)
       RETURNING id, name, description`,
      [input.value.name, input.value.description],
    );
    res.status(201).json({ message: "Field created successfully.", field: result.rows[0] });
  } catch (error) {
    console.error("Create admin field error:", error);
    res.status(500).json({ message: "Failed to create field." });
  }
};

const updateField = async (req, res) => {
  const fieldId = parseId(req.params.fieldId);
  if (!fieldId) return res.status(400).json({ message: "A valid field ID is required." });
  const input = readFieldInput(req.body || {});
  if (input.error) return res.status(400).json({ message: input.error });

  try {
    const result = await pool.query(
      `UPDATE fields SET name = $1, description = $2
       WHERE id = $3
       RETURNING id, name, description`,
      [input.value.name, input.value.description, fieldId],
    );
    if (!result.rows.length) return res.status(404).json({ message: "Field not found." });
    res.json({ message: "Field updated successfully.", field: result.rows[0] });
  } catch (error) {
    console.error("Update admin field error:", error);
    res.status(500).json({ message: "Failed to update field." });
  }
};

const deleteField = async (req, res) => {
  const fieldId = parseId(req.params.fieldId);
  if (!fieldId) return res.status(400).json({ message: "A valid field ID is required." });

  try {
    const result = await pool.query("DELETE FROM fields WHERE id = $1 RETURNING id", [fieldId]);
    if (!result.rows.length) return res.status(404).json({ message: "Field not found." });
    res.json({ message: "Field deleted successfully." });
  } catch (error) {
    if (error.code === "23503") {
      return res.status(409).json({
        message: "This field is assigned to users, alumni, or careers and cannot be deleted.",
      });
    }
    console.error("Delete admin field error:", error);
    res.status(500).json({ message: "Failed to delete field." });
  }
};

const getSkills = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT s.id, s.name, s.category, COUNT(cs.career_id)::int AS "careerCount"
       FROM skills s
       LEFT JOIN career_skills cs ON cs.skill_id = s.id
       GROUP BY s.id
       ORDER BY s.name`,
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Get admin skills error:", error);
    res.status(500).json({ message: "Failed to fetch skills." });
  }
};

const createSkill = async (req, res) => {
  const input = readSkillInput(req.body || {});
  if (input.error) return res.status(400).json({ message: input.error });

  try {
    const result = await pool.query(
      `INSERT INTO skills (name, category)
       VALUES ($1, $2)
       RETURNING id, name, category`,
      [input.value.name, input.value.category],
    );
    res.status(201).json({ message: "Skill created successfully.", skill: result.rows[0] });
  } catch (error) {
    console.error("Create admin skill error:", error);
    res.status(500).json({ message: "Failed to create skill." });
  }
};

const updateSkill = async (req, res) => {
  const skillId = parseId(req.params.skillId);
  if (!skillId) return res.status(400).json({ message: "A valid skill ID is required." });
  const input = readSkillInput(req.body || {});
  if (input.error) return res.status(400).json({ message: input.error });

  try {
    const result = await pool.query(
      `UPDATE skills SET name = $1, category = $2
       WHERE id = $3
       RETURNING id, name, category`,
      [input.value.name, input.value.category, skillId],
    );
    if (!result.rows.length) return res.status(404).json({ message: "Skill not found." });
    res.json({ message: "Skill updated successfully.", skill: result.rows[0] });
  } catch (error) {
    console.error("Update admin skill error:", error);
    res.status(500).json({ message: "Failed to update skill." });
  }
};

const deleteSkill = async (req, res) => {
  const skillId = parseId(req.params.skillId);
  if (!skillId) return res.status(400).json({ message: "A valid skill ID is required." });

  const client = await pool.connect();
  let transactionStarted = false;
  try {
    await client.query("BEGIN");
    transactionStarted = true;
    const skill = await client.query(
      "SELECT id FROM skills WHERE id = $1 FOR UPDATE",
      [skillId],
    );
    if (!skill.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(404).json({ message: "Skill not found." });
    }

    const usage = await client.query(
      `SELECT EXISTS (
         SELECT 1 FROM career_skills WHERE skill_id = $1
         UNION ALL
         SELECT 1 FROM student_skills WHERE skill_id = $1
       ) AS in_use`,
      [skillId],
    );
    if (usage.rows[0].in_use) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(409).json({
        message: "This skill is assigned to careers or student profiles. Remove those assignments before deleting it.",
      });
    }
    await client.query("DELETE FROM skills WHERE id = $1", [skillId]);
    await client.query("COMMIT");
    transactionStarted = false;
    res.json({ message: "Skill deleted successfully." });
  } catch (error) {
    if (transactionStarted) await client.query("ROLLBACK");
    if (error.code === "23503") {
      return res.status(409).json({
        message: "This skill is used by learning content and cannot be deleted.",
      });
    }
    console.error("Delete admin skill error:", error);
    res.status(500).json({ message: "Failed to delete skill." });
  } finally {
    client.release();
  }
};

const getCareerSkillRequirements = async (req, res) => {
  const careerId = parseId(req.params.careerId);
  if (!careerId) return res.status(400).json({ message: "A valid career ID is required." });

  try {
    const result = await pool.query(
      `SELECT s.id, s.name, s.category, cs.importance
       FROM career_skills cs
       JOIN skills s ON s.id = cs.skill_id
       WHERE cs.career_id = $1
       ORDER BY s.name`,
      [careerId],
    );
    res.json({ careerId, skills: result.rows });
  } catch (error) {
    console.error("Get career skill requirements error:", error);
    res.status(500).json({ message: "Failed to fetch career skill requirements." });
  }
};

const replaceCareerSkillRequirements = async (req, res) => {
  const careerId = parseId(req.params.careerId);
  if (!careerId) return res.status(400).json({ message: "A valid career ID is required." });
  if (!Array.isArray(req.body?.skills)) {
    return res.status(400).json({ message: "Skills must be provided as an array." });
  }

  const skillAssignments = [];
  const seenSkillIds = new Set();
  for (const assignment of req.body.skills) {
    const skillId = parseId(assignment?.skill_id);
    const importance = assignment?.importance;
    if (!skillId || seenSkillIds.has(skillId)) {
      return res.status(400).json({ message: "Each skill must have a unique, valid skill ID." });
    }
    if (!importanceLevels.includes(importance)) {
      return res.status(400).json({
        message: "Skill importance must be required, High, Medium, or Low.",
      });
    }
    seenSkillIds.add(skillId);
    skillAssignments.push({ skillId, importance });
  }

  const client = await pool.connect();
  let transactionStarted = false;
  try {
    await client.query("BEGIN");
    transactionStarted = true;
    const career = await client.query("SELECT id FROM careers WHERE id = $1", [careerId]);
    if (!career.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(404).json({ message: "Career not found." });
    }

    if (skillAssignments.length) {
      const ids = skillAssignments.map((item) => item.skillId);
      const existingSkills = await client.query(
        "SELECT id FROM skills WHERE id = ANY($1::int[])",
        [ids],
      );
      if (existingSkills.rows.length !== ids.length) {
        await client.query("ROLLBACK");
        transactionStarted = false;
        return res.status(404).json({ message: "One or more selected skills were not found." });
      }
    }

    await client.query("DELETE FROM career_skills WHERE career_id = $1", [careerId]);
    for (const assignment of skillAssignments) {
      await client.query(
        `INSERT INTO career_skills (career_id, skill_id, importance)
         VALUES ($1, $2, $3)`,
        [careerId, assignment.skillId, assignment.importance],
      );
    }
    await client.query("COMMIT");
    transactionStarted = false;
    res.json({
      message: "Career skill requirements saved.",
      careerId,
      skills: skillAssignments,
    });
  } catch (error) {
    if (transactionStarted) await client.query("ROLLBACK");
    console.error("Save career skill requirements error:", error);
    res.status(500).json({ message: "Failed to save career skill requirements." });
  } finally {
    client.release();
  }
};

const getProjects = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.*, c.title AS career, s.name AS skill_name
       FROM practical_projects p
       LEFT JOIN careers c ON c.id = p.career_id
       LEFT JOIN skills s ON s.id = p.skill_id
       ORDER BY p.created_at DESC, p.id DESC`,
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Get admin projects error:", error);
    res.status(500).json({ message: "Failed to fetch projects." });
  }
};

const getResources = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, c.title AS career, s.name AS skill_name
       FROM learning_resources r
       LEFT JOIN careers c ON c.id = r.career_id
       LEFT JOIN skills s ON s.id = r.skill_id
       ORDER BY r.created_at DESC, r.id DESC`,
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Get admin resources error:", error);
    res.status(500).json({ message: "Failed to fetch learning resources." });
  }
};

async function writeActivity(req, res, kind, id = null) {
  const input = readActivityInput(req.body || {}, kind);
  if (input.error) return res.status(400).json({ message: input.error });
  if (id !== null && !parseId(id)) {
    return res.status(400).json({ message: `A valid ${kind} ID is required.` });
  }

  try {
    const [careerExists, skillExists] = await Promise.all([
      relationExists("careers", input.value.career_id),
      relationExists("skills", input.value.skill_id),
    ]);
    if (!careerExists) return res.status(404).json({ message: "Career not found." });
    if (!skillExists) return res.status(404).json({ message: "Skill not found." });

    const table = kind === "project" ? "practical_projects" : "learning_resources";
    const columns = kind === "project"
      ? ["title", "description", "difficulty", "instructions", "career_id", "skill_id"]
      : ["title", "description", "resource_type", "url", "career_id", "skill_id"];
    const values = columns.map((column) => input.value[column]);

    let result;
    if (id === null) {
      result = await pool.query(
        `INSERT INTO ${table} (${columns.join(", ")})
         VALUES (${columns.map((_, index) => `$${index + 1}`).join(", ")})
         RETURNING *`,
        values,
      );
    } else {
      values.push(parseId(id));
      result = await pool.query(
        `UPDATE ${table}
         SET ${columns.map((column, index) => `${column} = $${index + 1}`).join(", ")}
         WHERE id = $${values.length}
         RETURNING *`,
        values,
      );
      if (!result.rows.length) {
        return res.status(404).json({ message: `${kind === "project" ? "Project" : "Learning resource"} not found.` });
      }
    }

    const label = kind === "project" ? "Project" : "Learning resource";
    return res.status(id === null ? 201 : 200).json({
      message: `${label} ${id === null ? "created" : "updated"} successfully.`,
      [kind]: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23503") {
      return res.status(409).json({ message: "A selected career or skill is no longer available." });
    }
    console.error(`Save admin ${kind} error:`, error);
    return res.status(500).json({ message: `Failed to save ${kind}.` });
  }
}

async function deleteActivity(req, res, kind) {
  const id = parseId(req.params[`${kind}Id`]);
  if (!id) return res.status(400).json({ message: `A valid ${kind} ID is required.` });

  const client = await pool.connect();
  let transactionStarted = false;
  try {
    const table = kind === "project" ? "practical_projects" : "learning_resources";
    const progressColumn = kind === "project" ? "project_id" : "resource_id";
    await client.query("BEGIN");
    transactionStarted = true;
    const activity = await client.query(
      `SELECT id FROM ${table} WHERE id = $1 FOR UPDATE`,
      [id],
    );
    if (!activity.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(404).json({ message: `${kind === "project" ? "Project" : "Learning resource"} not found.` });
    }

    const progress = await client.query(
      `SELECT id FROM student_learning_progress
       WHERE ${progressColumn} = $1
       LIMIT 1`,
      [id],
    );
    if (progress.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(409).json({
        message: `This ${kind} has student progress recorded and cannot be deleted.`,
      });
    }

    await client.query(`DELETE FROM ${table} WHERE id = $1`, [id]);
    await client.query("COMMIT");
    transactionStarted = false;
    res.json({ message: `${kind === "project" ? "Project" : "Learning resource"} deleted successfully.` });
  } catch (error) {
    if (transactionStarted) await client.query("ROLLBACK");
    console.error(`Delete admin ${kind} error:`, error);
    res.status(500).json({ message: `Failed to delete ${kind}.` });
  } finally {
    client.release();
  }
}

const createProject = (req, res) => writeActivity(req, res, "project");
const updateProject = (req, res) => writeActivity(req, res, "project", req.params.projectId);
const deleteProject = (req, res) => deleteActivity(req, res, "project");
const createResource = (req, res) => writeActivity(req, res, "resource");
const updateResource = (req, res) => writeActivity(req, res, "resource", req.params.resourceId);
const deleteResource = (req, res) => deleteActivity(req, res, "resource");

module.exports = {
  getFields,
  createField,
  updateField,
  deleteField,
  getSkills,
  createSkill,
  updateSkill,
  deleteSkill,
  getCareerSkillRequirements,
  replaceCareerSkillRequirements,
  getProjects,
  createProject,
  updateProject,
  deleteProject,
  getResources,
  createResource,
  updateResource,
  deleteResource,
};

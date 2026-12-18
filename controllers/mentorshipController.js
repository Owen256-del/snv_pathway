const pool = require("../config/db");

const sendMentorshipRequest = async (req, res) => {
  try {
    const { alumniId } = req.params;
    const userId = req.user.id;
    const { message } = req.body;

    const result = await pool.query(
      `
            INSERT INTO mentorship_requests
            (student_id, alumni_id, message)
            SELECT $1, alumni.id, $3
            FROM alumni
            WHERE alumni.id = $2
              AND alumni.mentorship_available IS TRUE
              AND alumni.archived_at IS NULL
            RETURNING *
            `,
      [userId, alumniId, message],
    );

    if (result.rows.length === 0) {
      return res.status(409).json({
        message: "This alum is not accepting new mentorship requests right now.",
      });
    }

    res.status(201).json({
      message: "Mentorship request sent successfully",
      request: result.rows[0],
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to send mentorship request",
    });
  }
};

const getMyMentorshipRequests = async (req, res) => {
  try {
    const userId = req.user.id;

    const results = await pool.query(
      `
        SELECT
          mentorship_requests.id,
          mentorship_requests.student_id,
          mentorship_requests.alumni_id,
          mentorship_requests.message,
          mentorship_requests.status,
          mentorship_requests.response_message,
          mentorship_requests.created_at,
          alumni.name AS alumni_name
        FROM mentorship_requests
        JOIN alumni
          ON mentorship_requests.alumni_id = alumni.id
        WHERE mentorship_requests.student_id = $1
        ORDER BY mentorship_requests.id DESC;
      `,
      [userId],
    );

    return res.status(200).json({
      message:
        results.rows.length > 0
          ? "Mentorship requests found"
          : "No mentorship requests found",
      data: results.rows,
    });
  } catch (error) {
    console.error("Get mentorship requests error:", error);

    return res.status(500).json({
      message: "Failed to fetch mentorship requests",
    });
  }
};

const getAlumniRequests = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT
                mentorship_requests.id,
                mentorship_requests.message,
                mentorship_requests.status,
                mentorship_requests.response_message,
                mentorship_requests.created_at,
                users.name AS student_name,
                users.email AS student_email
             FROM mentorship_requests
             JOIN alumni
                ON mentorship_requests.alumni_id = alumni.id
             JOIN users
                ON mentorship_requests.student_id = users.id
             WHERE alumni.user_id = $1
             ORDER BY mentorship_requests.created_at DESC`,
      [userId],
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to fetch mentorship requests",
    });
  }
};

const respondToMentorshipRequest = async (req, res) => {
  try {
    const userId = req.user.id;
    const { requestId } = req.params;
    const { status, response_message } = req.body;

    if (!["accepted", "declined"].includes(status)) {
      return res.status(400).json({
        message: "Status must be accepted or declined",
      });
    }

    const result = await pool.query(
      `UPDATE mentorship_requests AS mr
             SET status = $1,
                 response_message = $2
             FROM alumni AS a
             WHERE mr.id = $3
               AND mr.alumni_id = a.id
               AND a.user_id = $4
               AND mr.status = 'pending'
             RETURNING mr.*`,
      [status, response_message || null, requestId, userId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Request not found or you are not authorized to respond",
      });
    }

    res.json({
      message: "Mentorship request updated successfully",
      request: result.rows[0],
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to respond to mentorship request",
    });
  }
};

const cancelMentorship = async (req, res) => {
  try {
    const userId = req.user.id;
    const { requestId } = req.params;

    const result = await pool.query(
      `UPDATE mentorship_requests AS mr
       SET status = 'cancelled'
       FROM alumni AS a
       WHERE mr.id = $1
         AND mr.alumni_id = a.id
         AND a.user_id = $2
         AND mr.status = 'accepted'
       RETURNING mr.*`,
      [requestId, userId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Active mentorship not found or you are not authorized to cancel it.",
      });
    }

    return res.status(200).json({
      message: "Mentorship cancelled successfully.",
      request: result.rows[0],
    });
  } catch (error) {
    console.error("Cancel mentorship error:", error);
    return res.status(500).json({
      message: "Failed to cancel mentorship.",
    });
  }
};

const updateMentorshipRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { message } = req.body;
    const studentId = req.user.id;

    if (!message || !message.trim()) {
      return res.status(400).json({
        message: "A mentorship message is required.",
      });
    }

    const result = await pool.query(
      `SELECT id, status
             FROM mentorship_requests
             WHERE id = $1 AND student_id = $2`,
      [requestId, studentId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Mentorship request not found.",
      });
    }

    if (result.rows[0].status !== "pending") {
      return res.status(400).json({
        message: "Only pending requests can be edited.",
      });
    }

    const updated = await pool.query(
      `UPDATE mentorship_requests
             SET message = $1
             WHERE id = $2 AND student_id = $3
             RETURNING id, student_id, alumni_id, message, status`,
      [message.trim(), requestId, studentId],
    );

    return res.status(200).json({
      message: "Mentorship request updated successfully.",
      data: updated.rows[0],
    });
  } catch (error) {
    console.error("Update mentorship request error:", error);
    return res.status(500).json({
      message: "Could not update mentorship request.",
    });
  }
};

const deleteMentorshipRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const studentId = req.user.id;

    const result = await pool.query(
      `SELECT id, status
             FROM mentorship_requests
             WHERE id = $1 AND student_id = $2`,
      [requestId, studentId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Mentorship request not found.",
      });
    }

    if (result.rows[0].status !== "pending") {
      return res.status(400).json({
        message: "Only pending requests can be deleted.",
      });
    }

    await pool.query(
      `DELETE FROM mentorship_requests
             WHERE id = $1 AND student_id = $2`,
      [requestId, studentId],
    );

    return res.status(200).json({
      message: "Mentorship request deleted successfully.",
    });
  } catch (error) {
    console.error("Delete mentorship request error:", error);
    return res.status(500).json({
      message: "Could not delete mentorship request.",
    });
  }
};

module.exports = {
  getMyMentorshipRequests,
  sendMentorshipRequest,
  getAlumniRequests,
  respondToMentorshipRequest,
  cancelMentorship,
  updateMentorshipRequest,
  deleteMentorshipRequest,
};

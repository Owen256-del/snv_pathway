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
            VALUES ($1, $2, $3)
            RETURNING *
            `,
      [userId, alumniId, message],
    );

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
    mentorship_requests.student_id,
    mentorship_requests.alumni_id,
    mentorship_requests.message,
    mentorship_requests.status,
    alumni.name AS alumni_name
FROM mentorship_requests
JOIN alumni
    ON mentorship_requests.alumni_id = alumni.id
WHERE mentorship_requests.student_id = $1;
            `,
      [userId],
    );
    if (results.rows.length === 0) {
      return res.status(404).json({
        message: "No mentorship requests found for this user",
      });
    }
    res.status(200).json({
      message: "Mentorship requests found",
      data: results.rows,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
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

module.exports = {
  getMyMentorshipRequests,
  sendMentorshipRequest,
  getAlumniRequests,
  respondToMentorshipRequest,
};

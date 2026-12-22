const { query } = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

// GET /api/study-sessions
const getSessions = asyncHandler(async (req, res) => {
  const { date, week_start, month, subject_id, status } = req.query;
  let conditions = ['ss.user_id = $1'];
  let params = [req.user.id];
  let idx = 2;

  if (date) { conditions.push(`ss.study_date = $${idx++}`); params.push(date); }
  if (week_start) {
    conditions.push(`ss.study_date >= $${idx++} AND ss.study_date < $${idx++}`);
    params.push(week_start);
    const end = new Date(week_start); end.setDate(end.getDate() + 7);
    params.push(end.toISOString().split('T')[0]);
  }
  if (month) {
    const [y, m] = month.split('-');
    conditions.push(`EXTRACT(YEAR FROM ss.study_date) = $${idx++} AND EXTRACT(MONTH FROM ss.study_date) = $${idx++}`);
    params.push(y, m);
  }
  if (subject_id) { conditions.push(`ss.subject_id = $${idx++}`); params.push(subject_id); }
  if (status) { conditions.push(`ss.status = $${idx++}`); params.push(status); }

  const { rows } = await query(
    `SELECT ss.*, sub.name AS subject_name, sub.color AS subject_color
     FROM study_sessions ss
     JOIN subjects sub ON sub.id = ss.subject_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY ss.study_date ASC, ss.start_time ASC`,
    params
  );
  res.json({ success: true, data: rows });
});

// GET /api/study-sessions/:id
const getSession = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT ss.*, sub.name AS subject_name, sub.color AS subject_color
     FROM study_sessions ss JOIN subjects sub ON sub.id = ss.subject_id
     WHERE ss.id = $1 AND ss.user_id = $2`,
    [req.params.id, req.user.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'Session not found.' });
  res.json({ success: true, data: rows[0] });
});

// POST /api/study-sessions
const createSession = asyncHandler(async (req, res) => {
  const { subject_id, study_date, start_time, end_time, topic, objectives, notes } = req.body;

  // Verify subject belongs to user
  const { rows: subRows } = await query(
    'SELECT id FROM subjects WHERE id = $1 AND user_id = $2 AND is_active = TRUE',
    [subject_id, req.user.id]
  );
  if (!subRows.length) return res.status(404).json({ success: false, message: 'Subject not found.' });

  // Check for conflicts
  const { rows: conflicts } = await query(
    `SELECT id FROM study_sessions
     WHERE user_id = $1 AND study_date = $2 AND status NOT IN ('cancelled', 'rescheduled')
     AND NOT (end_time <= $3 OR start_time >= $4)`,
    [req.user.id, study_date, start_time, end_time]
  );
  if (conflicts.length) {
    return res.status(409).json({ success: false, message: 'This time slot conflicts with an existing session.' });
  }

  const { rows } = await query(
    `INSERT INTO study_sessions (user_id, subject_id, study_date, start_time, end_time, topic, objectives, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [req.user.id, subject_id, study_date, start_time, end_time, topic.trim(), objectives?.trim() || null, notes?.trim() || null]
  );
  res.status(201).json({ success: true, message: 'Session scheduled.', data: rows[0] });
});

// PUT /api/study-sessions/:id
const updateSession = asyncHandler(async (req, res) => {
  const { subject_id, study_date, start_time, end_time, topic, objectives, notes, status } = req.body;

  // Conflict check if time is changing
  if (study_date && start_time && end_time) {
    const { rows: conflicts } = await query(
      `SELECT id FROM study_sessions
       WHERE user_id = $1 AND study_date = $2 AND id != $3 AND status NOT IN ('cancelled', 'rescheduled')
       AND NOT (end_time <= $4 OR start_time >= $5)`,
      [req.user.id, study_date, req.params.id, start_time, end_time]
    );
    if (conflicts.length) {
      return res.status(409).json({ success: false, message: 'This time slot conflicts with an existing session.' });
    }
  }

  const { rows } = await query(
    `UPDATE study_sessions SET
       subject_id = COALESCE($1, subject_id),
       study_date = COALESCE($2, study_date),
       start_time = COALESCE($3, start_time),
       end_time = COALESCE($4, end_time),
       topic = COALESCE($5, topic),
       objectives = COALESCE($6, objectives),
       notes = COALESCE($7, notes),
       status = COALESCE($8, status),
       completed_at = CASE WHEN $8 = 'completed' AND completed_at IS NULL THEN NOW() ELSE completed_at END,
       updated_at = NOW()
     WHERE id = $9 AND user_id = $10 RETURNING *`,
    [subject_id, study_date, start_time, end_time, topic?.trim(), objectives?.trim(), notes?.trim(), status, req.params.id, req.user.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'Session not found.' });
  res.json({ success: true, message: 'Session updated.', data: rows[0] });
});

// PATCH /api/study-sessions/:id/status
const updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const { rows } = await query(
    `UPDATE study_sessions SET
       status = $1,
       completed_at = CASE WHEN $1 = 'completed' THEN NOW() ELSE completed_at END,
       updated_at = NOW()
     WHERE id = $2 AND user_id = $3 RETURNING *`,
    [status, req.params.id, req.user.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'Session not found.' });
  res.json({ success: true, message: `Session marked as ${status}.`, data: rows[0] });
});

// DELETE /api/study-sessions/:id
const deleteSession = asyncHandler(async (req, res) => {
  const { rows } = await query(
    'DELETE FROM study_sessions WHERE id = $1 AND user_id = $2 RETURNING id',
    [req.params.id, req.user.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'Session not found.' });
  res.json({ success: true, message: 'Session deleted.' });
});

module.exports = { getSessions, getSession, createSession, updateSession, updateStatus, deleteSession };

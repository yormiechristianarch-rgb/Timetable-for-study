const { query } = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

const getGoals = asyncHandler(async (req, res) => {
  const { status } = req.query;
  let sql = `SELECT g.*, sub.name AS subject_name, sub.color AS subject_color
             FROM study_goals g LEFT JOIN subjects sub ON sub.id = g.subject_id
             WHERE g.user_id = $1`;
  const params = [req.user.id];
  if (status) { sql += ` AND g.status = $2`; params.push(status); }
  sql += ' ORDER BY g.end_date ASC';
  const { rows } = await query(sql, params);
  res.json({ success: true, data: rows });
});

const getGoal = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT g.*, sub.name AS subject_name FROM study_goals g
     LEFT JOIN subjects sub ON sub.id = g.subject_id
     WHERE g.id = $1 AND g.user_id = $2`,
    [req.params.id, req.user.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'Goal not found.' });
  res.json({ success: true, data: rows[0] });
});

const createGoal = asyncHandler(async (req, res) => {
  const { subject_id, title, description, target_hours, target_sessions, start_date, end_date } = req.body;
  const { rows } = await query(
    `INSERT INTO study_goals (user_id, subject_id, title, description, target_hours, target_sessions, start_date, end_date)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [req.user.id, subject_id || null, title.trim(), description?.trim() || null,
     target_hours || null, target_sessions || null, start_date, end_date]
  );
  res.status(201).json({ success: true, message: 'Goal created.', data: rows[0] });
});

const updateGoal = asyncHandler(async (req, res) => {
  const { title, description, target_hours, target_sessions, start_date, end_date, status, progress_percentage } = req.body;
  const { rows } = await query(
    `UPDATE study_goals SET
       title = COALESCE($1, title), description = COALESCE($2, description),
       target_hours = COALESCE($3, target_hours), target_sessions = COALESCE($4, target_sessions),
       start_date = COALESCE($5, start_date), end_date = COALESCE($6, end_date),
       status = COALESCE($7, status), progress_percentage = COALESCE($8, progress_percentage),
       updated_at = NOW()
     WHERE id = $9 AND user_id = $10 RETURNING *`,
    [title?.trim(), description?.trim(), target_hours, target_sessions, start_date, end_date, status, progress_percentage, req.params.id, req.user.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'Goal not found.' });
  res.json({ success: true, message: 'Goal updated.', data: rows[0] });
});

const deleteGoal = asyncHandler(async (req, res) => {
  const { rows } = await query(
    'DELETE FROM study_goals WHERE id = $1 AND user_id = $2 RETURNING id',
    [req.params.id, req.user.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'Goal not found.' });
  res.json({ success: true, message: 'Goal deleted.' });
});

module.exports = { getGoals, getGoal, createGoal, updateGoal, deleteGoal };

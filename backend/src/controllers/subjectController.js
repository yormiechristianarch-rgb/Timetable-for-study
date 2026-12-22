const { query } = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

// GET /api/subjects
const getSubjects = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT s.*,
       COUNT(DISTINCT ss.id) FILTER (WHERE ss.status = 'completed') AS completed_sessions,
       COUNT(DISTINCT ss.id) AS total_sessions,
       COALESCE(SUM(ss.duration_minutes) FILTER (WHERE ss.status = 'completed'), 0) AS total_minutes_studied
     FROM subjects s
     LEFT JOIN study_sessions ss ON ss.subject_id = s.id
     WHERE s.user_id = $1 AND s.is_active = TRUE
     GROUP BY s.id
     ORDER BY s.created_at DESC`,
    [req.user.id]
  );
  res.json({ success: true, data: rows });
});

// GET /api/subjects/:id
const getSubject = asyncHandler(async (req, res) => {
  const { rows } = await query(
    'SELECT * FROM subjects WHERE id = $1 AND user_id = $2 AND is_active = TRUE',
    [req.params.id, req.user.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'Subject not found.' });
  res.json({ success: true, data: rows[0] });
});

// POST /api/subjects
const createSubject = asyncHandler(async (req, res) => {
  const { name, code, description, color, priority, weekly_hours_target } = req.body;
  const { rows } = await query(
    `INSERT INTO subjects (user_id, name, code, description, color, priority, weekly_hours_target)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [req.user.id, name.trim(), code?.trim() || null, description?.trim() || null,
     color || '#3B82F6', priority || 'medium', weekly_hours_target || 0]
  );
  res.status(201).json({ success: true, message: 'Subject created.', data: rows[0] });
});

// PUT /api/subjects/:id
const updateSubject = asyncHandler(async (req, res) => {
  const { name, code, description, color, priority, weekly_hours_target } = req.body;
  const { rows } = await query(
    `UPDATE subjects SET
       name = COALESCE($1, name),
       code = COALESCE($2, code),
       description = COALESCE($3, description),
       color = COALESCE($4, color),
       priority = COALESCE($5, priority),
       weekly_hours_target = COALESCE($6, weekly_hours_target),
       updated_at = NOW()
     WHERE id = $7 AND user_id = $8 AND is_active = TRUE
     RETURNING *`,
    [name?.trim(), code?.trim() || null, description?.trim() || null,
     color, priority, weekly_hours_target, req.params.id, req.user.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'Subject not found.' });
  res.json({ success: true, message: 'Subject updated.', data: rows[0] });
});

// DELETE /api/subjects/:id
const deleteSubject = asyncHandler(async (req, res) => {
  const { rows } = await query(
    'UPDATE subjects SET is_active = FALSE, updated_at = NOW() WHERE id = $1 AND user_id = $2 RETURNING id',
    [req.params.id, req.user.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'Subject not found.' });
  res.json({ success: true, message: 'Subject deleted.' });
});

module.exports = { getSubjects, getSubject, createSubject, updateSubject, deleteSubject };

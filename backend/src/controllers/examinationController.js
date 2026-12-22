const { query } = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

const getExaminations = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT e.*, sub.name AS subject_name, sub.color AS subject_color,
       (e.exam_date - CURRENT_DATE) AS days_until
     FROM examinations e
     JOIN subjects sub ON sub.id = e.subject_id
     WHERE e.user_id = $1
     ORDER BY e.exam_date ASC, e.exam_time ASC`,
    [req.user.id]
  );
  res.json({ success: true, data: rows });
});

const getExamination = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT e.*, sub.name AS subject_name, sub.color AS subject_color
     FROM examinations e JOIN subjects sub ON sub.id = e.subject_id
     WHERE e.id = $1 AND e.user_id = $2`,
    [req.params.id, req.user.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'Examination not found.' });
  res.json({ success: true, data: rows[0] });
});

const createExamination = asyncHandler(async (req, res) => {
  const { subject_id, title, exam_date, exam_time, venue, duration_minutes, topics_to_cover, notes } = req.body;

  const { rows: subRows } = await query(
    'SELECT id FROM subjects WHERE id = $1 AND user_id = $2 AND is_active = TRUE',
    [subject_id, req.user.id]
  );
  if (!subRows.length) return res.status(404).json({ success: false, message: 'Subject not found.' });

  const { rows } = await query(
    `INSERT INTO examinations (user_id, subject_id, title, exam_date, exam_time, venue, duration_minutes, topics_to_cover, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
    [req.user.id, subject_id, title.trim(), exam_date, exam_time || null,
     venue?.trim() || null, duration_minutes || null, topics_to_cover?.trim() || null, notes?.trim() || null]
  );
  res.status(201).json({ success: true, message: 'Examination added.', data: rows[0] });
});

const updateExamination = asyncHandler(async (req, res) => {
  const { title, exam_date, exam_time, venue, duration_minutes, topics_to_cover, preparation_status, notes } = req.body;
  const { rows } = await query(
    `UPDATE examinations SET
       title = COALESCE($1, title), exam_date = COALESCE($2, exam_date),
       exam_time = COALESCE($3, exam_time), venue = COALESCE($4, venue),
       duration_minutes = COALESCE($5, duration_minutes), topics_to_cover = COALESCE($6, topics_to_cover),
       preparation_status = COALESCE($7, preparation_status), notes = COALESCE($8, notes),
       updated_at = NOW()
     WHERE id = $9 AND user_id = $10 RETURNING *`,
    [title?.trim(), exam_date, exam_time, venue?.trim(), duration_minutes, topics_to_cover?.trim(), preparation_status, notes?.trim(), req.params.id, req.user.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'Examination not found.' });
  res.json({ success: true, message: 'Examination updated.', data: rows[0] });
});

const deleteExamination = asyncHandler(async (req, res) => {
  const { rows } = await query(
    'DELETE FROM examinations WHERE id = $1 AND user_id = $2 RETURNING id',
    [req.params.id, req.user.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'Examination not found.' });
  res.json({ success: true, message: 'Examination deleted.' });
});

module.exports = { getExaminations, getExamination, createExamination, updateExamination, deleteExamination };

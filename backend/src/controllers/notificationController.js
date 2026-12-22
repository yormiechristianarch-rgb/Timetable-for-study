const { query } = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

const getNotifications = asyncHandler(async (req, res) => {
  const { unread_only } = req.query;
  let sql = 'SELECT * FROM notifications WHERE user_id = $1';
  if (unread_only === 'true') sql += ' AND is_read = FALSE';
  sql += ' ORDER BY created_at DESC LIMIT 100';
  const { rows } = await query(sql, [req.user.id]);
  const { rows: countRows } = await query(
    'SELECT COUNT(*) AS unread FROM notifications WHERE user_id = $1 AND is_read = FALSE',
    [req.user.id]
  );
  res.json({ success: true, data: rows, unread_count: parseInt(countRows[0].unread) });
});

const markRead = asyncHandler(async (req, res) => {
  await query(
    'UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2',
    [req.params.id, req.user.id]
  );
  res.json({ success: true, message: 'Notification marked as read.' });
});

const markAllRead = asyncHandler(async (req, res) => {
  await query('UPDATE notifications SET is_read = TRUE WHERE user_id = $1', [req.user.id]);
  res.json({ success: true, message: 'All notifications marked as read.' });
});

const deleteNotification = asyncHandler(async (req, res) => {
  await query('DELETE FROM notifications WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
  res.json({ success: true, message: 'Notification deleted.' });
});

// Auto-generate notifications for upcoming sessions & exams
const generateReminders = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  // Sessions in next 24 hours not already notified
  const { rows: sessions } = await query(
    `SELECT ss.id, ss.topic, ss.study_date, ss.start_time, sub.name AS subject_name
     FROM study_sessions ss JOIN subjects sub ON sub.id = ss.subject_id
     WHERE ss.user_id = $1 AND ss.status = 'scheduled'
     AND (ss.study_date || ' ' || ss.start_time)::timestamptz BETWEEN NOW() AND NOW() + INTERVAL '24 hours'
     AND NOT EXISTS (
       SELECT 1 FROM notifications n WHERE n.user_id = $1 AND n.reference_id = ss.id AND n.type = 'session_reminder'
     )`,
    [userId]
  );

  for (const s of sessions) {
    await query(
      `INSERT INTO notifications (user_id, type, title, message, reference_id, reference_type)
       VALUES ($1, 'session_reminder', $2, $3, $4, 'study_session')`,
      [userId, `Upcoming: ${s.subject_name}`, `You have a study session for "${s.topic}" scheduled today.`, s.id]
    );
  }

  // Exams in next 7 days
  const { rows: exams } = await query(
    `SELECT e.id, e.title, e.exam_date, sub.name AS subject_name
     FROM examinations e JOIN subjects sub ON sub.id = e.subject_id
     WHERE e.user_id = $1 AND e.exam_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 7
     AND NOT EXISTS (
       SELECT 1 FROM notifications n WHERE n.user_id = $1 AND n.reference_id = e.id AND n.type = 'exam_reminder'
     )`,
    [userId]
  );

  for (const e of exams) {
    const days = Math.ceil((new Date(e.exam_date) - new Date()) / 86400000);
    await query(
      `INSERT INTO notifications (user_id, type, title, message, reference_id, reference_type)
       VALUES ($1, 'exam_reminder', $2, $3, $4, 'examination')`,
      [userId, `Exam in ${days} day(s): ${e.subject_name}`, `Your "${e.title}" exam is coming up on ${e.exam_date}.`, e.id]
    );
  }

  res.json({ success: true, message: 'Reminders generated.', generated: sessions.length + exams.length });
});

module.exports = { getNotifications, markRead, markAllRead, deleteNotification, generateReminders };

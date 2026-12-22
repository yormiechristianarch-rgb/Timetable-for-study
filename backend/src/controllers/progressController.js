const { query } = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

// GET /api/progress/summary
const getSummary = asyncHandler(async (req, res) => {
  const { period = 'week' } = req.query;
  let interval;
  if (period === 'week') interval = '7 days';
  else if (period === 'month') interval = '30 days';
  else interval = '365 days';

  const { rows: overall } = await query(
    `SELECT
       COUNT(*) FILTER (WHERE status = 'completed') AS completed_sessions,
       COUNT(*) FILTER (WHERE status = 'missed') AS missed_sessions,
       COUNT(*) AS total_sessions,
       COALESCE(SUM(duration_minutes) FILTER (WHERE status = 'completed'), 0) AS total_minutes,
       ROUND(COUNT(*) FILTER (WHERE status = 'completed')::numeric / NULLIF(COUNT(*), 0) * 100, 1) AS completion_rate
     FROM study_sessions
     WHERE user_id = $1 AND study_date >= CURRENT_DATE - $2::interval`,
    [req.user.id, interval]
  );

  const { rows: bySubject } = await query(
    `SELECT sub.name, sub.color, sub.id,
       COUNT(ss.id) FILTER (WHERE ss.status = 'completed') AS completed,
       COUNT(ss.id) AS total,
       COALESCE(SUM(ss.duration_minutes) FILTER (WHERE ss.status = 'completed'), 0) AS minutes
     FROM subjects sub
     LEFT JOIN study_sessions ss ON ss.subject_id = sub.id
       AND ss.study_date >= CURRENT_DATE - $2::interval
     WHERE sub.user_id = $1 AND sub.is_active = TRUE
     GROUP BY sub.id ORDER BY minutes DESC`,
    [req.user.id, interval]
  );

  const { rows: daily } = await query(
    `SELECT study_date,
       COUNT(*) FILTER (WHERE status = 'completed') AS completed,
       COUNT(*) AS total,
       COALESCE(SUM(duration_minutes) FILTER (WHERE status = 'completed'), 0) AS minutes
     FROM study_sessions
     WHERE user_id = $1 AND study_date >= CURRENT_DATE - $2::interval
     GROUP BY study_date ORDER BY study_date ASC`,
    [req.user.id, interval]
  );

  res.json({
    success: true,
    data: {
      period,
      overall: overall[0],
      by_subject: bySubject,
      daily,
    },
  });
});

// GET /api/progress/weekly
const getWeekly = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT
       DATE_TRUNC('week', study_date)::date AS week_start,
       COUNT(*) FILTER (WHERE status = 'completed') AS completed,
       COUNT(*) AS total,
       COALESCE(SUM(duration_minutes) FILTER (WHERE status = 'completed'), 0) AS minutes
     FROM study_sessions
     WHERE user_id = $1 AND study_date >= CURRENT_DATE - INTERVAL '12 weeks'
     GROUP BY week_start ORDER BY week_start ASC`,
    [req.user.id]
  );
  res.json({ success: true, data: rows });
});

// GET /api/progress/monthly
const getMonthly = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT
       TO_CHAR(study_date, 'YYYY-MM') AS month,
       COUNT(*) FILTER (WHERE status = 'completed') AS completed,
       COUNT(*) AS total,
       COALESCE(SUM(duration_minutes) FILTER (WHERE status = 'completed'), 0) AS minutes
     FROM study_sessions
     WHERE user_id = $1 AND study_date >= CURRENT_DATE - INTERVAL '12 months'
     GROUP BY month ORDER BY month ASC`,
    [req.user.id]
  );
  res.json({ success: true, data: rows });
});

module.exports = { getSummary, getWeekly, getMonthly };

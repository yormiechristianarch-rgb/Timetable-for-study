const { query } = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

const getDashboard = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const today = new Date().toISOString().split('T')[0];

  // Today's sessions
  const { rows: todaySessions } = await query(
    `SELECT ss.*, sub.name AS subject_name, sub.color AS subject_color
     FROM study_sessions ss JOIN subjects sub ON sub.id = ss.subject_id
     WHERE ss.user_id = $1 AND ss.study_date = $2
     ORDER BY ss.start_time ASC`,
    [userId, today]
  );

  // Subject count
  const { rows: subjectCount } = await query(
    'SELECT COUNT(*) AS count FROM subjects WHERE user_id = $1 AND is_active = TRUE',
    [userId]
  );

  // This week stats
  const { rows: weekStats } = await query(
    `SELECT
       COUNT(*) FILTER (WHERE status = 'completed') AS completed,
       COUNT(*) FILTER (WHERE status = 'missed') AS missed,
       COUNT(*) FILTER (WHERE status = 'scheduled') AS scheduled,
       COALESCE(SUM(duration_minutes) FILTER (WHERE status = 'completed'), 0) AS minutes_studied
     FROM study_sessions
     WHERE user_id = $1
     AND study_date >= DATE_TRUNC('week', CURRENT_DATE)
     AND study_date < DATE_TRUNC('week', CURRENT_DATE) + INTERVAL '7 days'`,
    [userId]
  );

  // Upcoming exams (next 30 days)
  const { rows: upcomingExams } = await query(
    `SELECT e.*, sub.name AS subject_name, sub.color AS subject_color,
       (e.exam_date - CURRENT_DATE) AS days_until
     FROM examinations e JOIN subjects sub ON sub.id = e.subject_id
     WHERE e.user_id = $1 AND e.exam_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 30
     ORDER BY e.exam_date ASC LIMIT 5`,
    [userId]
  );

  // All-time session completion
  const { rows: allTime } = await query(
    `SELECT
       COUNT(*) AS total,
       COUNT(*) FILTER (WHERE status = 'completed') AS completed,
       ROUND(COUNT(*) FILTER (WHERE status = 'completed')::numeric / NULLIF(COUNT(*), 0) * 100, 1) AS completion_rate
     FROM study_sessions WHERE user_id = $1`,
    [userId]
  );

  // Weekly chart (last 7 days)
  const { rows: weeklyChart } = await query(
    `SELECT study_date,
       COALESCE(SUM(duration_minutes) FILTER (WHERE status = 'completed'), 0) AS minutes
     FROM study_sessions
     WHERE user_id = $1 AND study_date >= CURRENT_DATE - 6
     GROUP BY study_date ORDER BY study_date ASC`,
    [userId]
  );

  // Unread notifications count
  const { rows: notifCount } = await query(
    'SELECT COUNT(*) AS count FROM notifications WHERE user_id = $1 AND is_read = FALSE',
    [userId]
  );

  res.json({
    success: true,
    data: {
      today_sessions: todaySessions,
      subject_count: parseInt(subjectCount[0].count),
      week_stats: weekStats[0],
      upcoming_exams: upcomingExams,
      all_time: allTime[0],
      weekly_chart: weeklyChart,
      unread_notifications: parseInt(notifCount[0].count),
    },
  });
});

module.exports = { getDashboard };

const bcrypt = require('bcryptjs');
const { query } = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

const getSettings = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT u.full_name, u.email, u.profile_picture, u.time_zone, u.preferred_study_hours, u.theme,
            s.*
     FROM users u LEFT JOIN user_settings s ON s.user_id = u.id
     WHERE u.id = $1`,
    [req.user.id]
  );
  res.json({ success: true, data: rows[0] });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { full_name, time_zone, preferred_study_hours, theme, profile_picture } = req.body;
  const { rows } = await query(
    `UPDATE users SET
       full_name = COALESCE($1, full_name),
       time_zone = COALESCE($2, time_zone),
       preferred_study_hours = COALESCE($3, preferred_study_hours),
       theme = COALESCE($4, theme),
       profile_picture = COALESCE($5, profile_picture),
       updated_at = NOW()
     WHERE id = $6
     RETURNING id, full_name, email, profile_picture, time_zone, preferred_study_hours, theme`,
    [full_name?.trim(), time_zone, preferred_study_hours, theme, profile_picture, req.user.id]
  );
  res.json({ success: true, message: 'Profile updated.', data: rows[0] });
});

const updateNotificationSettings = asyncHandler(async (req, res) => {
  const {
    notify_session_reminder, notify_exam_reminder, notify_goal_deadline,
    notify_missed_session, reminder_minutes_before,
    preferred_start_time, preferred_end_time, weekly_study_target_hours
  } = req.body;

  const { rows } = await query(
    `INSERT INTO user_settings (user_id, notify_session_reminder, notify_exam_reminder,
       notify_goal_deadline, notify_missed_session, reminder_minutes_before,
       preferred_start_time, preferred_end_time, weekly_study_target_hours)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (user_id) DO UPDATE SET
       notify_session_reminder = COALESCE(EXCLUDED.notify_session_reminder, user_settings.notify_session_reminder),
       notify_exam_reminder = COALESCE(EXCLUDED.notify_exam_reminder, user_settings.notify_exam_reminder),
       notify_goal_deadline = COALESCE(EXCLUDED.notify_goal_deadline, user_settings.notify_goal_deadline),
       notify_missed_session = COALESCE(EXCLUDED.notify_missed_session, user_settings.notify_missed_session),
       reminder_minutes_before = COALESCE(EXCLUDED.reminder_minutes_before, user_settings.reminder_minutes_before),
       preferred_start_time = COALESCE(EXCLUDED.preferred_start_time, user_settings.preferred_start_time),
       preferred_end_time = COALESCE(EXCLUDED.preferred_end_time, user_settings.preferred_end_time),
       weekly_study_target_hours = COALESCE(EXCLUDED.weekly_study_target_hours, user_settings.weekly_study_target_hours),
       updated_at = NOW()
     RETURNING *`,
    [req.user.id, notify_session_reminder, notify_exam_reminder,
     notify_goal_deadline, notify_missed_session, reminder_minutes_before,
     preferred_start_time, preferred_end_time, weekly_study_target_hours]
  );
  res.json({ success: true, message: 'Settings updated.', data: rows[0] });
});

module.exports = { getSettings, updateProfile, updateNotificationSettings };

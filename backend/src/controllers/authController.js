const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { query } = require('../config/database');
const { generateToken } = require('../utils/jwt');
const { sendPasswordResetEmail } = require('../utils/email');
const { asyncHandler } = require('../middleware/errorHandler');

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { full_name, email, password } = req.body;

  const { rows: existing } = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
  if (existing.length) {
    return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
  }

  const salt = await bcrypt.genSalt(12);
  const password_hash = await bcrypt.hash(password, salt);

  const { rows } = await query(
    `INSERT INTO users (full_name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, full_name, email, created_at`,
    [full_name.trim(), email.toLowerCase(), password_hash]
  );

  const user = rows[0];

  // Create default settings
  await query('INSERT INTO user_settings (user_id) VALUES ($1) ON CONFLICT DO NOTHING', [user.id]);

  const token = generateToken(user.id);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: { token, user: { id: user.id, full_name: user.full_name, email: user.email } },
  });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const { rows } = await query(
    'SELECT id, full_name, email, password_hash, profile_picture, theme, is_active FROM users WHERE email = $1',
    [email.toLowerCase()]
  );

  if (!rows.length) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  const user = rows[0];
  if (!user.is_active) {
    return res.status(403).json({ success: false, message: 'Account is deactivated.' });
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  const token = generateToken(user.id);

  res.json({
    success: true,
    message: 'Login successful.',
    data: {
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        profile_picture: user.profile_picture,
        theme: user.theme,
      },
    },
  });
});

// POST /api/auth/forgot-password
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const { rows } = await query('SELECT id, full_name, email FROM users WHERE email = $1', [email.toLowerCase()]);

  // Always respond success to prevent user enumeration
  if (!rows.length) {
    return res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
  }

  const user = rows[0];
  const resetToken = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await query(
    'UPDATE users SET reset_password_token = $1, reset_password_expires = $2 WHERE id = $3',
    [resetToken, expires, user.id]
  );

  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
  try {
    await sendPasswordResetEmail(user.email, user.full_name, resetToken, resetUrl);
  } catch (err) {
    console.error('Failed to send reset email:', err.message);
  }

  res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
});

// POST /api/auth/reset-password
const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;

  const { rows } = await query(
    'SELECT id FROM users WHERE reset_password_token = $1 AND reset_password_expires > NOW()',
    [token]
  );

  if (!rows.length) {
    return res.status(400).json({ success: false, message: 'Invalid or expired reset token.' });
  }

  const salt = await bcrypt.genSalt(12);
  const password_hash = await bcrypt.hash(password, salt);

  await query(
    'UPDATE users SET password_hash = $1, reset_password_token = NULL, reset_password_expires = NULL WHERE id = $2',
    [password_hash, rows[0].id]
  );

  res.json({ success: true, message: 'Password reset successfully. You can now log in.' });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT u.id, u.full_name, u.email, u.profile_picture, u.time_zone, u.preferred_study_hours, u.theme, u.created_at,
            s.notify_session_reminder, s.notify_exam_reminder, s.notify_goal_deadline,
            s.notify_missed_session, s.reminder_minutes_before,
            s.preferred_start_time, s.preferred_end_time, s.weekly_study_target_hours
     FROM users u
     LEFT JOIN user_settings s ON s.user_id = u.id
     WHERE u.id = $1`,
    [req.user.id]
  );
  res.json({ success: true, data: rows[0] });
});

// PUT /api/auth/change-password
const changePassword = asyncHandler(async (req, res) => {
  const { current_password, new_password } = req.body;

  const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
  const isMatch = await bcrypt.compare(current_password, rows[0].password_hash);
  if (!isMatch) {
    return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
  }

  const salt = await bcrypt.genSalt(12);
  const password_hash = await bcrypt.hash(new_password, salt);
  await query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [password_hash, req.user.id]);

  res.json({ success: true, message: 'Password changed successfully.' });
});

module.exports = { register, login, forgotPassword, resetPassword, getMe, changePassword };

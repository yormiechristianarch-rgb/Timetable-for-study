const nodemailer = require('nodemailer');

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const sendPasswordResetEmail = async (email, fullName, resetToken, resetUrl) => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.warn('Email credentials not configured. Skipping email send.');
    return;
  }
  const transporter = createTransporter();
  await transporter.sendMail({
    from: `"StudyTime" <${process.env.EMAIL_FROM || process.env.SMTP_USER}>`,
    to: email,
    subject: 'Reset Your Password – StudyTime',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;background:#f9fafb;border-radius:8px;">
        <h2 style="color:#1e40af;">Reset Your Password</h2>
        <p>Hi ${fullName},</p>
        <p>You requested a password reset. Click the button below to set a new password. This link expires in 1 hour.</p>
        <a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px;margin:16px 0;">Reset Password</a>
        <p style="color:#6b7280;font-size:12px;">If you didn't request this, ignore this email.</p>
        <p style="color:#6b7280;font-size:12px;">Token: ${resetToken}</p>
      </div>
    `,
  });
};

module.exports = { sendPasswordResetEmail };

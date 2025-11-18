const nodemailer = require('nodemailer');
const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, FRONTEND_URL } = require('../config/env');

const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_PORT === 465,
  auth: SMTP_USER && SMTP_PASS ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
});

async function sendVerificationEmail(user, token) {
  const url = `${FRONTEND_URL}/verify/${token}`;
  const info = await transporter.sendMail({
    from: `NyayaAI <${SMTP_USER}>`,
    to: user.email,
    subject: 'Verify your email',
    html: `Please verify your email by clicking <a href="${url}">here</a>. This link expires in 24 hours.`,
  });
  return info;
}

async function sendPasswordResetEmail(user, token) {
  const url = `${FRONTEND_URL}/reset-password/${token}`;
  const info = await transporter.sendMail({
    from: `NyayaAI <${SMTP_USER}>`,
    to: user.email,
    subject: 'Reset your password',
    html: `You requested a password reset. Click <a href="${url}">here</a> to reset. This link expires in 1 hour.`,
  });
  return info;
}

module.exports = { sendVerificationEmail, sendPasswordResetEmail };
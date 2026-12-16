const nodemailer = require('nodemailer');

function isSmtpConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

function createTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 587);

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function sendPasswordResetCode({ to, name, code }) {
  if (!isSmtpConfigured()) {
    return { sent: false, reason: 'SMTP_USER or SMTP_PASS is not configured' };
  }

  const transporter = createTransporter();
  const from = process.env.SMTP_FROM || `DocVerify <${process.env.SMTP_USER}>`;

  await transporter.sendMail({
    from,
    to,
    subject: 'DocVerify — Your Password Reset Verification Code',
    text: `Hello ${name || 'there'},\n\nYour DocVerify password reset code is: ${code}\n\nThis code expires in 15 minutes. If you did not request a password reset, you can safely ignore this email.`,
    html: `
      <div style="font-family: Inter, Arial, sans-serif; color: #0f172a; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="margin: 0 0 12px; font-size: 18px;">DocVerify Password Reset</h2>
        <p style="margin: 0 0 16px; color: #475569; font-size: 14px;">Hello ${name || 'there'}, use the 6-digit verification code below to reset your password:</p>
        <div style="font-family: monospace; font-size: 28px; font-weight: 700; letter-spacing: 6px; padding: 14px 18px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; text-align: center; color: #1d4ed8;">
          ${code}
        </div>
        <p style="margin: 16px 0 0; color: #64748b; font-size: 12px;">This code expires in 15 minutes. If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });

  return { sent: true };
}

module.exports = { isSmtpConfigured, sendPasswordResetCode };

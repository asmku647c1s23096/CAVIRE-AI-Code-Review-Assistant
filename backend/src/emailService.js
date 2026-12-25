const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.BREVO_SMTP_HOST,
  port: Number(process.env.BREVO_SMTP_PORT || 587),
  secure: false,
  auth: {
    user: process.env.BREVO_SMTP_USER,
    pass: process.env.BREVO_SMTP_KEY
  }
});

async function sendPasswordResetEmail(email, resetLink) {
  return transporter.sendMail({
    from: `"CAVIRE" <${process.env.EMAIL_FROM}>`,
    to: email,
    subject: "CAVIRE - Reset Your Password",
    text: `You requested a password reset. Open this link to reset your password: ${resetLink}\n\nThis link expires in 15 minutes. If you did not request this, ignore this email.`,
    html: `
      <div style="font-family:Arial,sans-serif;padding:20px">
        <h2>CAVIRE Password Reset</h2>
        <p>You requested to reset your password.</p>
        <p>
          <a href="${resetLink}"
             style="background:#2563eb;color:white;padding:12px 20px;text-decoration:none;border-radius:6px">
            Reset Password
          </a>
        </p>
        <p>This link expires in 15 minutes.</p>
        <p>If you did not request this, ignore this email.</p>
      </div>
    `
  });
}

module.exports = { sendPasswordResetEmail };
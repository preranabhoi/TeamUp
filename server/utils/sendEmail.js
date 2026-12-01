import { createMailTransporter } from "../config/mail.js";

/**
 * Send an email safely using Nodemailer.
 * If SMTP is not configured or sending fails, logs a warning/error
 * and returns without throwing so API database updates are never rolled back.
 */
const sendEmail = async ({ to, subject, html, text }) => {
  const transporter = createMailTransporter();

  if (!transporter) {
    console.warn(
      `[Email Warning] SMTP is not configured. Skipping email to ${to} ("${subject}").`
    );
    return { sent: false, skipped: true };
  }

  const from =
    process.env.EMAIL_FROM || `TeamUp <${process.env.SMTP_USER}>`;

  try {
    const info = await transporter.sendMail({
      from,
      to,
      subject,
      text,
      html,
    });
    return { sent: true, messageId: info.messageId };
  } catch (error) {
    console.error(
      `[Email Error] Failed to send email to ${to} ("${subject}"): ${error.message}`
    );
    return { sent: false, error: error.message };
  }
};

export default sendEmail;

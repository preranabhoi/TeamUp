import {
  categorizeSmtpError,
  createMailTransporter,
  isSmtpConfigured,
} from "../config/mail.js";

/**
 * Send an email safely using Nodemailer.
 * Returns a structured status:
 * - "SMTP Not Configured"
 * - "Email Sent"
 * - "Email Failed"
 * Never throws so primary database operations are never rolled back.
 */
const sendEmail = async ({ to, subject, html, text }) => {
  if (!isSmtpConfigured()) {
    console.warn(
      `[SMTP Not Configured] Skipping email to ${to} ("${subject}").`
    );
    return {
      status: "SMTP Not Configured",
      sent: false,
      skipped: true,
    };
  }

  const transporter = createMailTransporter();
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
    console.log(`[Email Sent] To: ${to} | MessageId: ${info.messageId}`);
    return {
      status: "Email Sent",
      sent: true,
      messageId: info.messageId,
    };
  } catch (error) {
    const safeReason = categorizeSmtpError(error);
    console.error(
      `[Email Failed] To: ${to} ("${subject}") | Reason: ${safeReason}`
    );
    return {
      status: "Email Failed",
      sent: false,
      error: safeReason,
    };
  }
};

export default sendEmail;

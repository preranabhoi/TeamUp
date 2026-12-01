import nodemailer from "nodemailer";

/**
 * Return the list of missing SMTP environment variables.
 */
export const getMissingSmtpEnvVars = () => {
  const required = ["SMTP_HOST", "SMTP_USER", "SMTP_PASS"];
  return required.filter((key) => !String(process.env[key] || "").trim());
};

/**
 * Check whether required SMTP environment variables are configured.
 */
export const isSmtpConfigured = () => {
  return getMissingSmtpEnvVars().length === 0;
};

/**
 * Categorize Nodemailer / SMTP errors into clear, safe messages without leaking secrets.
 */
export const categorizeSmtpError = (error) => {
  const msg = String(error?.message || "Unknown SMTP error");
  const code = error?.code || "";
  const responseCode = error?.responseCode;

  if (code === "EAUTH" || responseCode === 535 || responseCode === 534) {
    return "SMTP authentication failed. Check SMTP_USER and SMTP_PASS (for Gmail, use an App Password rather than your account password).";
  }

  if (code === "ETIMEDOUT" || code === "ESOCKETTIMEDOUT") {
    return "SMTP connection timed out. Check SMTP_HOST, SMTP_PORT, and firewall/network rules.";
  }

  if (code === "ECONNREFUSED" || code === "ENOTFOUND" || code === "EHOSTUNREACH") {
    return `Could not connect to SMTP host (${process.env.SMTP_HOST}:${process.env.SMTP_PORT || 587}). Verify SMTP_HOST and SMTP_PORT.`;
  }

  if (
    code === "ESOCKET" ||
    code === "EPROTO" ||
    msg.toLowerCase().includes("wrong version number")
  ) {
    return "SMTP TLS/port mismatch. Use SMTP_SECURE=true with port 465, or SMTP_SECURE=false with STARTTLS port 587.";
  }

  return msg;
};

/**
 * Create a Nodemailer transporter using SMTP credentials from .env.
 * Supports Gmail (smtp.gmail.com) and standard STARTTLS (587) / SMTPS (465).
 * Returns null if SMTP is not configured.
 */
export const createMailTransporter = () => {
  if (!isSmtpConfigured()) {
    return null;
  }

  const host = String(process.env.SMTP_HOST).trim();
  const port = Number(process.env.SMTP_PORT) || 587;
  const secureEnv = String(process.env.SMTP_SECURE || "").trim().toLowerCase();
  const secure =
    secureEnv === "true" ? true : secureEnv === "false" ? false : port === 465;

  const user = String(process.env.SMTP_USER).trim();
  const pass = String(process.env.SMTP_PASS);

  return nodemailer.createTransport({
    host,
    port,
    secure,
    requireTLS: !secure && port === 587,
    auth: {
      user,
      pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
};

/**
 * Verify SMTP server connectivity and credentials without sending an email.
 */
export const verifySmtpConnection = async () => {
  const missingVars = getMissingSmtpEnvVars();
  if (missingVars.length > 0) {
    return {
      ok: false,
      status: "SMTP Not Configured",
      missingVars,
      error: `Missing SMTP environment variables: ${missingVars.join(", ")}`,
    };
  }

  const transporter = createMailTransporter();
  try {
    await transporter.verify();
    return { ok: true, status: "SMTP Verified" };
  } catch (error) {
    return {
      ok: false,
      status: "SMTP Verification Failed",
      error: categorizeSmtpError(error),
    };
  }
};

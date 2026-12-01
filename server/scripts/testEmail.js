import dotenv from "dotenv";
import { verifySmtpConnection } from "../config/mail.js";
import sendEmail from "../utils/sendEmail.js";

dotenv.config();

const runSmtpTest = async () => {
  console.log("=== TeamUp SMTP Verification & Test Utility ===");
  console.log(`SMTP_HOST: ${process.env.SMTP_HOST || "(not set)"}`);
  console.log(`SMTP_PORT: ${process.env.SMTP_PORT || "(not set, default 587)"}`);
  console.log(`SMTP_SECURE: ${process.env.SMTP_SECURE || "(auto)"}`);
  console.log(`SMTP_USER: ${process.env.SMTP_USER || "(not set)"}`);
  console.log(
    `SMTP_PASS: ${process.env.SMTP_PASS ? "(configured)" : "(not set)"}`
  );

  const verifyResult = await verifySmtpConnection();
  if (!verifyResult.ok) {
    console.error(`\n[FAILED] ${verifyResult.status}: ${verifyResult.error}`);
    process.exit(1);
  }

  console.log("\n[OK] SMTP connection and authentication verified.");

  const recipient =
    process.argv[2] || process.env.TEST_EMAIL_TO || process.env.SMTP_USER;

  if (!recipient) {
    console.error(
      "[FAILED] No test recipient found. Pass an email argument (npm run test:email -- you@example.com) or set TEST_EMAIL_TO."
    );
    process.exit(1);
  }

  console.log(`Sending test email to ${recipient}...`);
  const result = await sendEmail({
    to: recipient,
    subject: "TeamUp SMTP Test Email",
    text: "Your TeamUp Nodemailer SMTP configuration is working correctly.",
    html: `<div style="font-family: Arial, sans-serif; padding: 16px;">
      <h2 style="color: #4f46e5; margin-top: 0;">TeamUp SMTP Test</h2>
      <p>Your Nodemailer SMTP configuration is verified and delivering emails properly.</p>
    </div>`,
  });

  if (!result.sent) {
    console.error(`\n[FAILED] ${result.status}: ${result.error || "Unknown error"}`);
    process.exit(1);
  }

  console.log(`\n[SUCCESS] Test email delivered! Message ID: ${result.messageId}`);
  process.exit(0);
};

runSmtpTest();

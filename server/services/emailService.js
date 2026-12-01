import sendEmail from "../utils/sendEmail.js";

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const getAppUrl = () => {
  const raw = process.env.APP_URL || process.env.CLIENT_URL || "http://localhost:5173";
  return raw.split(",")[0].trim();
};

const wrapEmailLayout = ({ heading, bodyHtml }) => `
  <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
    <div style="background-color: #4f46e5; color: #ffffff; padding: 18px 24px;">
      <h2 style="margin: 0; font-size: 20px;">TeamUp</h2>
      <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">Find Your Project Teammates</p>
    </div>
    <div style="padding: 24px;">
      <h3 style="margin-top: 0; color: #111827;">${heading}</h3>
      ${bodyHtml}
      <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
      <p style="font-size: 12px; color: #6b7280; margin: 0;">
        This is an automated notification from TeamUp.
      </p>
    </div>
  </div>
`;

/**
 * Email 1: Notify project creator when a student submits a join request.
 */
export const sendNewJoinRequestEmail = async ({
  creatorEmail,
  creatorName,
  applicantName,
  projectTitle,
  projectId,
}) => {
  const safeCreator = escapeHtml(creatorName);
  const safeApplicant = escapeHtml(applicantName);
  const safeTitle = escapeHtml(projectTitle);
  const requestsLink = `${getAppUrl()}/projects/${projectId}/requests`;

  const subject = `New join request for "${projectTitle}" on TeamUp`;
  const text = `Hi ${creatorName},\n\n${applicantName} has applied to join your project "${projectTitle}". A new request is waiting for your review on TeamUp (${requestsLink}).`;
  const html = wrapEmailLayout({
    heading: "New Collaboration Request",
    bodyHtml: `
      <p>Hi <strong>${safeCreator}</strong>,</p>
      <p><strong>${safeApplicant}</strong> has applied to join your project <strong>"${safeTitle}"</strong>.</p>
      <p>A new request is waiting for your review.</p>
      <p style="margin: 20px 0;">
        <a href="${escapeHtml(requestsLink)}" style="background-color: #4f46e5; color: #ffffff; padding: 10px 18px; text-decoration: none; border-radius: 6px; display: inline-block;">
          Review Request
        </a>
      </p>
    `,
  });

  return sendEmail({ to: creatorEmail, subject, text, html });
};

/**
 * Email 2: Notify applicant when their join request is accepted.
 */
export const sendRequestAcceptedEmail = async ({
  applicantEmail,
  applicantName,
  projectTitle,
  projectId,
}) => {
  const safeApplicant = escapeHtml(applicantName);
  const safeTitle = escapeHtml(projectTitle);
  const workspaceLink = `${getAppUrl()}/projects/${projectId}/workspace`;

  const subject = `Your request to join "${projectTitle}" was accepted!`;
  const text = `Hi ${applicantName},\n\nGreat news! Your request to join the project "${projectTitle}" has been accepted. Open your Project Workspace (${workspaceLink}) to collaborate with your team.`;
  const html = wrapEmailLayout({
    heading: "Application Accepted!",
    bodyHtml: `
      <p>Hi <strong>${safeApplicant}</strong>,</p>
      <p>Great news! Your request to join <strong>"${safeTitle}"</strong> has been <strong style="color: #16a34a;">accepted</strong>.</p>
      <p>You now have access to the Project Workspace, team chat, and shared files.</p>
      <p style="margin: 20px 0;">
        <a href="${escapeHtml(workspaceLink)}" style="background-color: #16a34a; color: #ffffff; padding: 10px 18px; text-decoration: none; border-radius: 6px; display: inline-block;">
          Open Project Workspace
        </a>
      </p>
    `,
  });

  return sendEmail({ to: applicantEmail, subject, text, html });
};

/**
 * Email 3: Notify applicant when their join request is rejected.
 */
export const sendRequestRejectedEmail = async ({
  applicantEmail,
  applicantName,
  projectTitle,
}) => {
  const safeApplicant = escapeHtml(applicantName);
  const safeTitle = escapeHtml(projectTitle);
  const exploreLink = `${getAppUrl()}/explore`;

  const subject = `Update on your request for "${projectTitle}"`;
  const text = `Hi ${applicantName},\n\nYour request to join "${projectTitle}" was not accepted at this time. Keep exploring other projects on TeamUp (${exploreLink})!`;
  const html = wrapEmailLayout({
    heading: "Application Status Update",
    bodyHtml: `
      <p>Hi <strong>${safeApplicant}</strong>,</p>
      <p>Your request to join <strong>"${safeTitle}"</strong> was updated to <strong>Rejected</strong>.</p>
      <p>There are plenty of other student projects looking for your skills on TeamUp.</p>
      <p style="margin: 20px 0;">
        <a href="${escapeHtml(exploreLink)}" style="background-color: #4f46e5; color: #ffffff; padding: 10px 18px; text-decoration: none; border-radius: 6px; display: inline-block;">
          Explore More Projects
        </a>
      </p>
    `,
  });

  return sendEmail({ to: applicantEmail, subject, text, html });
};

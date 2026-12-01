import crypto from "node:crypto";

// Track used nonces in memory until expiry to prevent OAuth state replay
const pendingNonces = new Map();

const getStateSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is required for GitHub OAuth state signing");
  }
  return secret;
};

const cleanupExpiredNonces = () => {
  const now = Date.now();
  for (const [nonce, expiresAt] of pendingNonces.entries()) {
    if (expiresAt < now) {
      pendingNonces.delete(nonce);
    }
  }
};

/**
 * Create a signed, short-lived CSRF state parameter for GitHub OAuth.
 */
export const createGithubOAuthState = ({ userId, redirectPath = "/profile" }) => {
  cleanupExpiredNonces();

  const nonce = crypto.randomBytes(16).toString("hex");
  const exp = Date.now() + 10 * 60 * 1000; // 10 minutes
  pendingNonces.set(nonce, exp);

  const safeRedirect =
    typeof redirectPath === "string" && redirectPath.startsWith("/")
      ? redirectPath
      : "/profile";

  const payload = Buffer.from(
    JSON.stringify({ userId: String(userId), nonce, redirectPath: safeRedirect, exp }),
    "utf8"
  ).toString("base64url");

  const signature = crypto
    .createHmac("sha256", getStateSecret())
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
};

/**
 * Verify and consume a GitHub OAuth state parameter.
 */
export const verifyGithubOAuthState = (stateParam) => {
  cleanupExpiredNonces();

  if (!stateParam || typeof stateParam !== "string" || !stateParam.includes(".")) {
    throw new Error("Missing or malformed OAuth state parameter");
  }

  const [payload, signature] = stateParam.split(".");
  if (!payload || !signature) {
    throw new Error("Malformed OAuth state parameter");
  }

  const expectedSig = crypto
    .createHmac("sha256", getStateSecret())
    .update(payload)
    .digest("base64url");

  const sigBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSig);

  if (
    sigBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(sigBuffer, expectedBuffer)
  ) {
    throw new Error("Invalid OAuth state signature");
  }

  const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));

  if (!parsed.exp || Date.now() > parsed.exp) {
    throw new Error("OAuth state has expired");
  }

  if (!parsed.nonce || !pendingNonces.has(parsed.nonce)) {
    throw new Error("OAuth state nonce is invalid or has already been used");
  }

  pendingNonces.delete(parsed.nonce);
  return parsed;
};

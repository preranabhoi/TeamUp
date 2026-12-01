import crypto from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

/**
 * Derive a 32-byte key buffer from GITHUB_TOKEN_ENCRYPTION_KEY.
 * Accepts a 64-character hex string or hashes an arbitrary secret string with SHA-256.
 */
const getEncryptionKey = () => {
  const rawKey = process.env.GITHUB_TOKEN_ENCRYPTION_KEY;
  if (!rawKey) {
    throw new Error(
      "GITHUB_TOKEN_ENCRYPTION_KEY is not configured in environment variables"
    );
  }

  if (/^[0-9a-fA-F]{64}$/.test(rawKey.trim())) {
    return Buffer.from(rawKey.trim(), "hex");
  }

  return crypto.createHash("sha256").update(rawKey).digest();
};

/**
 * Encrypt sensitive text (such as a GitHub OAuth access token) using AES-256-GCM.
 */
export const encryptText = (plainText) => {
  if (!plainText) return "";

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString(
    "hex"
  )}`;
};

/**
 * Decrypt an AES-256-GCM encrypted payload formatted as iv:authTag:cipherText.
 */
export const decryptText = (encryptedPayload) => {
  if (!encryptedPayload) return "";

  const parts = encryptedPayload.split(":");
  if (parts.length !== 3) {
    throw new Error("Invalid encrypted token payload format");
  }

  const [ivHex, authTagHex, cipherTextHex] = parts;
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(authTagHex, "hex"));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(cipherTextHex, "hex")),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
};

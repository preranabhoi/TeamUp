import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Dedicated local storage directory strictly outside Express static paths and client/public
export const UPLOADS_ROOT = path.resolve(__dirname, "..", "uploads");

export const ensureDirectoryExists = (dirPath) => {
  fs.mkdirSync(dirPath, { recursive: true });
};

/**
 * Resolve a stored relative path safely inside UPLOADS_ROOT.
 * Blocks path traversal attempts.
 */
export const resolveSafeFilePath = (relativeStoragePath) => {
  if (!relativeStoragePath || typeof relativeStoragePath !== "string") {
    throw new Error("Invalid storage path");
  }

  const resolved = path.resolve(UPLOADS_ROOT, relativeStoragePath);
  const rootWithSep = UPLOADS_ROOT.endsWith(path.sep)
    ? UPLOADS_ROOT
    : `${UPLOADS_ROOT}${path.sep}`;

  if (!resolved.startsWith(rootWithSep)) {
    throw new Error("Path traversal blocked");
  }

  return resolved;
};

/**
 * Delete a file from local storage safely.
 */
export const deleteStoredFile = async (relativeStoragePath) => {
  try {
    const safePath = resolveSafeFilePath(relativeStoragePath);
    if (fs.existsSync(safePath)) {
      await fs.promises.unlink(safePath);
    }
  } catch (error) {
    console.error("Storage delete warning:", error.message);
  }
};

/**
 * Sanitize original filename for Content-Disposition downloads.
 */
export const sanitizeDownloadFilename = (name = "download") => {
  return path.basename(String(name)).replace(/["\r\n]/g, "_");
};

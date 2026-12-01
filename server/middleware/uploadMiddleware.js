import crypto from "node:crypto";
import path from "node:path";
import multer from "multer";
import {
  UPLOADS_ROOT,
  ensureDirectoryExists,
} from "../services/storageService.js";

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_FILE_TYPES = {
  ".pdf": ["application/pdf"],
  ".doc": ["application/msword"],
  ".docx": [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  ".ppt": ["application/vnd.ms-powerpoint"],
  ".pptx": [
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ],
  ".xls": ["application/vnd.ms-excel"],
  ".xlsx": [
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ],
  ".txt": ["text/plain"],
  ".png": ["image/png"],
  ".jpg": ["image/jpeg"],
  ".jpeg": ["image/jpeg"],
  ".webp": ["image/webp"],
};

const storage = multer.diskStorage({
  destination(req, _file, cb) {
    try {
      const projectId = req.params.projectId;
      const projectUploadDir = path.join(UPLOADS_ROOT, String(projectId));
      ensureDirectoryExists(projectUploadDir);
      cb(null, projectUploadDir);
    } catch (error) {
      cb(error);
    }
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const safeExt = Object.hasOwn(ALLOWED_FILE_TYPES, ext) ? ext : "";
    const uniqueName = `${crypto.randomUUID()}${safeExt}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const mime = (file.mimetype || "").toLowerCase();

  const allowedMimes = ALLOWED_FILE_TYPES[ext];
  if (!allowedMimes) {
    const err = new Error(
      `Unsupported file extension "${ext || "unknown"}". Allowed: ${Object.keys(
        ALLOWED_FILE_TYPES
      ).join(", ")}`
    );
    err.statusCode = 400;
    return cb(err);
  }

  if (!allowedMimes.includes(mime)) {
    const err = new Error(
      `File MIME type "${mime}" does not match allowed type for ${ext} files.`
    );
    err.statusCode = 400;
    return cb(err);
  }

  return cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
});

/**
 * Wrap Multer single-file upload to return clean 400/413 JSON errors.
 */
export const uploadSingleProjectFile = (req, res, next) => {
  upload.single("file")(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({
          success: false,
          message: "File exceeds the maximum allowed size of 10 MB.",
        });
      }
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }

    return res.status(err.statusCode || 400).json({
      success: false,
      message: err.message || "Invalid file upload.",
    });
  });
};

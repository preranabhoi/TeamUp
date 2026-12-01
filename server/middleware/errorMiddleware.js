/**
 * Handle requests to undefined routes with a clean 404 JSON response.
 */
export const notFound = (req, res, _next) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

/**
 * Centralized Express error handler.
 * Normalizes Zod, Mongoose, and JWT errors without leaking internal details.
 */
export const errorHandler = (err, _req, res, _next) => {
  // Zod validation error
  if (err.name === "ZodError") {
    const errors = (err.issues || []).map((issue) => ({
      field: issue.path.join(".") || "body",
      message: issue.message,
    }));

    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors,
    });
  }

  // Invalid MongoDB ObjectId (e.g. /api/projects/not-an-id)
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || "resource"} ID format`,
    });
  }

  // MongoDB duplicate key error (unique email or unique project+applicant)
  if (err.code === 11000) {
    const duplicateFields = Object.keys(err.keyPattern || err.keyValue || {});
    let message = "Duplicate resource value";

    if (duplicateFields.includes("email")) {
      message = "An account with this email already exists";
    } else if (
      duplicateFields.includes("project") &&
      duplicateFields.includes("applicant")
    ) {
      message = "You have already submitted a join request for this project";
    }

    return res.status(409).json({
      success: false,
      message,
    });
  }

  // Mongoose schema validation error
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((val) => ({
      field: val.path,
      message: val.message,
    }));

    return res.status(400).json({
      success: false,
      message: "Database validation failed",
      errors,
    });
  }

  // JWT errors
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token",
    });
  }

  const statusCode = err.statusCode || 500;

  if (statusCode >= 500) {
    console.error("Server error:", err);
  }

  res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500 && process.env.NODE_ENV === "production"
        ? "Internal server error"
        : statusCode >= 500
        ? "An unexpected server error occurred"
        : err.message,
  });
};

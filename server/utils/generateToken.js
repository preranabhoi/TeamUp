import jwt from "jsonwebtoken";

/**
 * Generate a signed JWT for an authenticated user (expires in 1 day).
 */
const generateToken = (userId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured in environment variables");
  }

  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });
};

export default generateToken;

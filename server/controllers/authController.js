import User from "../models/User.js";
import generateToken from "../utils/generateToken.js";
import {
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from "../validators/authValidator.js";

/**
 * Format user data safely without exposing password or encrypted GitHub tokens.
 */
export const formatUserResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  skills: user.skills,
  bio: user.bio,
  githubUsername: user.githubUsername || "",
  githubConnected: Boolean(user.githubConnected),
  githubConnectedAt: user.githubConnectedAt || null,
  createdAt: user.createdAt,
});

/**
 * @desc    Register a new student account
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = async (req, res, next) => {
  try {
    const validatedData = registerSchema.parse(req.body);

    const existingUser = await User.findOne({ email: validatedData.email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    const user = await User.create(validatedData);
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Authenticate user and return JWT
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (req, res, next) => {
  try {
    const validatedData = loginSchema.parse(req.body);

    const user = await User.findOne({ email: validatedData.email }).select(
      "+password"
    );
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const isPasswordValid = await user.comparePassword(validatedData.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get currently logged-in user's profile
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      user: formatUserResponse(req.user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update current user's profile (including GitHub username)
 * @route   PUT /api/auth/profile
 * @access  Private
 */
export const updateProfile = async (req, res, next) => {
  try {
    const validatedData = updateProfileSchema.parse(req.body);

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (validatedData.name !== undefined) user.name = validatedData.name;
    if (validatedData.skills !== undefined) user.skills = validatedData.skills;
    if (validatedData.bio !== undefined) user.bio = validatedData.bio;
    if (validatedData.githubUsername !== undefined) {
      user.githubUsername = validatedData.githubUsername;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

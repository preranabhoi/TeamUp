import User from "../models/User.js";
import { decryptText, encryptText } from "../utils/crypto.js";
import {
  createGithubOAuthState,
  verifyGithubOAuthState,
} from "../utils/githubState.js";
import {
  buildGithubAuthorizeUrl,
  exchangeCodeForToken,
  fetchAuthenticatedGithubUser,
  isGithubAppConfigured,
} from "../services/githubService.js";
import { formatUserResponse } from "./authController.js";

const getClientRedirectBase = () => {
  const clientOrigins = process.env.CLIENT_URL || "http://localhost:5173";
  return clientOrigins.split(",")[0].trim() || "http://localhost:5173";
};

/**
 * @desc    Initiate GitHub App user authorization flow
 * @route   GET /api/github/connect
 * @access  Private
 */
export const connectGithub = async (req, res, next) => {
  try {
    if (!isGithubAppConfigured()) {
      return res.status(503).json({
        success: false,
        code: "GITHUB_NOT_CONFIGURED",
        message:
          "GitHub App integration is not configured on the server. Use manual invitation fallback instead.",
      });
    }

    const redirectPath =
      typeof req.query.redirect === "string" ? req.query.redirect : "/profile";

    const state = createGithubOAuthState({
      userId: req.user._id,
      redirectPath,
    });

    const authorizeUrl = buildGithubAuthorizeUrl(state);

    res.status(200).json({
      success: true,
      authorizeUrl,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Handle GitHub OAuth callback, verify CSRF state, exchange code, and store encrypted token
 * @route   GET /api/github/callback
 * @access  Public (validated via signed CSRF state)
 */
export const githubCallback = async (req, res) => {
  const clientBase = getClientRedirectBase();
  let redirectPath = "/profile";

  try {
    const { code, state, error: oauthError } = req.query;

    if (oauthError) {
      return res.redirect(
        `${clientBase}${redirectPath}?github=error&reason=${encodeURIComponent(
          String(oauthError)
        )}`
      );
    }

    if (!code || !state) {
      return res.redirect(
        `${clientBase}${redirectPath}?github=error&reason=missing_code_or_state`
      );
    }

    if (!isGithubAppConfigured()) {
      return res.redirect(
        `${clientBase}${redirectPath}?github=error&reason=github_not_configured`
      );
    }

    const parsedState = verifyGithubOAuthState(String(state));
    redirectPath = parsedState.redirectPath || "/profile";

    const accessToken = await exchangeCodeForToken(String(code));
    const githubUser = await fetchAuthenticatedGithubUser(accessToken);

    const encryptedToken = encryptText(accessToken);

    const user = await User.findById(parsedState.userId);
    if (!user) {
      return res.redirect(
        `${clientBase}${redirectPath}?github=error&reason=user_not_found`
      );
    }

    user.githubUsername = githubUser.login;
    user.githubConnected = true;
    user.githubConnectedAt = new Date();
    user.githubAccessTokenEncrypted = encryptedToken;
    await user.save();

    return res.redirect(`${clientBase}${redirectPath}?github=connected`);
  } catch (error) {
    console.error("GitHub OAuth callback error:", error.message);
    return res.redirect(
      `${clientBase}${redirectPath}?github=error&reason=${encodeURIComponent(
        error.message || "oauth_failed"
      )}`
    );
  }
};

/**
 * @desc    Return current user's GitHub connection status (never exposes access tokens)
 * @route   GET /api/github/status
 * @access  Private
 */
export const getGithubStatus = async (req, res, next) => {
  try {
    const configured = isGithubAppConfigured();
    const shouldVerify = req.query.verify === "true";

    const user = await User.findById(req.user._id).select(
      "+githubAccessTokenEncrypted"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (
      shouldVerify &&
      configured &&
      user.githubConnected &&
      user.githubAccessTokenEncrypted
    ) {
      try {
        const token = decryptText(user.githubAccessTokenEncrypted);
        const ghUser = await fetchAuthenticatedGithubUser(token);
        if (ghUser.login && ghUser.login !== user.githubUsername) {
          user.githubUsername = ghUser.login;
          await user.save();
        }
      } catch (err) {
        if (err.statusCode === 401) {
          user.githubConnected = false;
          user.githubConnectedAt = null;
          user.githubAccessTokenEncrypted = "";
          await user.save();
        }
      }
    }

    res.status(200).json({
      success: true,
      configured,
      githubConnected: Boolean(user.githubConnected),
      githubUsername: user.githubUsername || "",
      githubConnectedAt: user.githubConnectedAt || null,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Disconnect the authenticated user's GitHub account
 * @route   DELETE /api/github/disconnect
 * @access  Private
 */
export const disconnectGithub = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select(
      "+githubAccessTokenEncrypted"
    );
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.githubConnected = false;
    user.githubConnectedAt = null;
    user.githubAccessTokenEncrypted = "";
    await user.save();

    res.status(200).json({
      success: true,
      message: "GitHub account disconnected successfully",
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

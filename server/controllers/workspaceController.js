import Project from "../models/Project.js";
import JoinRequest from "../models/JoinRequest.js";
import User from "../models/User.js";
import GitHubInvitation from "../models/GitHubInvitation.js";
import { decryptText } from "../utils/crypto.js";
import {
  checkCollaborator,
  fetchRepositoryInfo,
  findPendingRepoInvitation,
  inviteCollaborator,
  isGithubAppConfigured,
} from "../services/githubService.js";
import {
  inviteMemberSchema,
  refreshGithubStatusSchema,
} from "../validators/githubValidator.js";

const formatInvitationSummary = (inv, fallbackGithubUsername = "") => ({
  _id: inv?._id || null,
  invitationStatus: inv?.invitationStatus || "Not Invited",
  githubUsername: inv?.githubUsername || fallbackGithubUsername || "",
  invitationId: inv?.invitationId || "",
  lastError: inv?.lastError || "",
  invitedAt: inv?.invitedAt || null,
  updatedAt: inv?.updatedAt || null,
});

/**
 * @desc    Get authorized project workspace (creator + accepted members only)
 * @route   GET /api/projects/:projectId/workspace
 * @access  Private (Creator or Accepted Member)
 */
export const getProjectWorkspace = async (req, res, next) => {
  try {
    const project = req.workspaceProject;
    const role = req.workspaceRole;

    const [acceptedRequests, invitations] = await Promise.all([
      JoinRequest.find({ project: project._id, status: "Accepted" })
        .populate("applicant", "name email skills bio githubUsername")
        .sort({ updatedAt: 1 }),
      GitHubInvitation.find({ project: project._id }),
    ]);

    const invitationByMember = new Map();
    invitations.forEach((inv) => {
      invitationByMember.set(inv.member.toString(), inv);
    });

    const creatorData = {
      _id: project.creator._id,
      name: project.creator.name,
      email: project.creator.email,
      skills: project.creator.skills || [],
      bio: project.creator.bio || "",
      githubUsername: project.creator.githubUsername || "",
      githubConnected: Boolean(project.creator.githubConnected),
    };

    const teamMembers = [
      {
        _id: creatorData._id,
        name: creatorData.name,
        email: creatorData.email,
        skills: creatorData.skills,
        bio: creatorData.bio,
        githubUsername: creatorData.githubUsername,
        role: "creator",
        joinedAt: project.createdAt,
        invitation: null,
      },
      ...acceptedRequests
        .filter((reqDoc) => reqDoc.applicant)
        .map((reqDoc) => {
          const member = reqDoc.applicant;
          const inv = invitationByMember.get(member._id.toString());
          return {
            _id: member._id,
            name: member.name,
            email: member.email,
            skills: member.skills || [],
            bio: member.bio || "",
            githubUsername: member.githubUsername || "",
            role: "member",
            joinedAt: reqDoc.updatedAt || reqDoc.createdAt,
            invitation: formatInvitationSummary(inv, member.githubUsername),
          };
        }),
    ];

    const currentTeamSize = teamMembers.length;
    const githubConfigured = isGithubAppConfigured();

    // Only report repository visibility when reliably fetched from GitHub API
    let repoVisibility = null;
    if (
      githubConfigured &&
      creatorData.githubConnected &&
      project.githubRepoOwner &&
      project.githubRepoName
    ) {
      const creatorWithToken = await User.findById(creatorData._id).select(
        "+githubAccessTokenEncrypted"
      );
      if (creatorWithToken?.githubAccessTokenEncrypted) {
        try {
          const token = decryptText(creatorWithToken.githubAccessTokenEncrypted);
          const repoInfo = await fetchRepositoryInfo(
            token,
            project.githubRepoOwner,
            project.githubRepoName
          );
          if (repoInfo.ok) {
            repoVisibility = repoInfo.visibility;
          }
        } catch {
          repoVisibility = null;
        }
      }
    }

    const myInvitation =
      role === "member"
        ? formatInvitationSummary(
            invitationByMember.get(req.user._id.toString()),
            req.user.githubUsername
          )
        : null;

    res.status(200).json({
      success: true,
      workspace: {
        project: {
          _id: project._id,
          title: project.title,
          description: project.description,
          category: project.category,
          requiredSkills: project.requiredSkills || [],
          teamSize: project.teamSize,
          status: project.status,
          currentTeamSize,
          availableSpots: Math.max(0, project.teamSize - currentTeamSize),
          githubRepoUrl: project.githubRepoUrl || "",
          githubRepoOwner: project.githubRepoOwner || "",
          githubRepoName: project.githubRepoName || "",
          repoVisibility,
          createdAt: project.createdAt,
          updatedAt: project.updatedAt,
        },
        creator: creatorData,
        teamMembers,
        githubRepoUrl: project.githubRepoUrl || "",
        currentUserRole: role,
        githubIntegration: {
          configured: githubConfigured,
          creatorConnected: creatorData.githubConnected,
          creatorGithubUsername: creatorData.githubUsername,
        },
        myInvitation,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Invite an accepted TeamUp member to the project's GitHub repository (or record manual fallback)
 * @route   POST /api/projects/:projectId/github/invite
 * @access  Private (Creator only)
 */
export const inviteMemberToGithub = async (req, res, next) => {
  try {
    const { memberId, mode } = inviteMemberSchema.parse(req.body);
    const project = req.workspaceProject;

    // 1. Verify target student has an Accepted JoinRequest on this project
    const acceptedRequest = await JoinRequest.findOne({
      project: project._id,
      applicant: memberId,
      status: "Accepted",
    });

    if (!acceptedRequest) {
      return res.status(400).json({
        success: false,
        message:
          "Only students with an Accepted TeamUp application can be invited to GitHub",
      });
    }

    // 2. Verify GitHub repository URL is configured on the project
    if (
      !project.githubRepoUrl ||
      !project.githubRepoOwner ||
      !project.githubRepoName
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please add a GitHub repository URL to this project before inviting teammates",
      });
    }

    // 3. Verify target student has a GitHub username
    const student = await User.findById(memberId);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Target student account not found",
      });
    }

    if (!student.githubUsername) {
      return res.status(400).json({
        success: false,
        message: `${student.name} has not added a GitHub username to their profile yet`,
      });
    }

    // 4. Prevent duplicate active or completed invitations
    const existingInvite = await GitHubInvitation.findOne({
      project: project._id,
      member: student._id,
    });

    if (
      existingInvite &&
      ["Invitation Pending", "Already Collaborator", "Invitation Accepted"].includes(
        existingInvite.invitationStatus
      )
    ) {
      return res.status(409).json({
        success: false,
        message: `GitHub invitation is already "${existingInvite.invitationStatus}" for ${student.githubUsername}`,
        invitation: formatInvitationSummary(
          existingInvite,
          student.githubUsername
        ),
      });
    }

    const githubConfigured = isGithubAppConfigured();

    // 5. Manual fallback when GitHub App is not configured or manual mode is requested
    if (!githubConfigured || mode === "manual") {
      const manualInvite = await GitHubInvitation.findOneAndUpdate(
        { project: project._id, member: student._id },
        {
          invitedBy: req.user._id,
          githubUsername: student.githubUsername,
          invitationId: "",
          invitationStatus: "Manual Action Required",
          lastError: "",
          invitedAt: new Date(),
        },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
      );

      return res.status(200).json({
        success: true,
        manualFallback: true,
        message: githubConfigured
          ? `Recorded manual invitation workflow for @${student.githubUsername}. Add them directly in your GitHub repository settings.`
          : `GitHub App is not configured. Marked as Manual Action Required for @${student.githubUsername}.`,
        invitation: formatInvitationSummary(
          manualInvite,
          student.githubUsername
        ),
      });
    }

    // 6. Verify creator has connected their GitHub account
    const creator = await User.findById(req.user._id).select(
      "+githubAccessTokenEncrypted"
    );

    if (!creator?.githubConnected || !creator.githubAccessTokenEncrypted) {
      return res.status(400).json({
        success: false,
        code: "GITHUB_NOT_CONNECTED",
        message:
          "Please connect your GitHub account first to send automatic invitations, or use the manual invitation fallback.",
      });
    }

    let accessToken;
    try {
      accessToken = decryptText(creator.githubAccessTokenEncrypted);
    } catch {
      return res.status(500).json({
        success: false,
        message:
          "Unable to decrypt stored GitHub authorization. Please reconnect your GitHub account.",
      });
    }

    const owner = project.githubRepoOwner;
    const repo = project.githubRepoName;
    const targetUsername = student.githubUsername;

    // 7. Check if student is already a collaborator on GitHub
    const collabCheck = await checkCollaborator(
      accessToken,
      owner,
      repo,
      targetUsername
    );

    if (collabCheck.status === 401) {
      creator.githubConnected = false;
      creator.githubConnectedAt = null;
      creator.githubAccessTokenEncrypted = "";
      await creator.save();

      const failedInvite = await GitHubInvitation.findOneAndUpdate(
        { project: project._id, member: student._id },
        {
          invitedBy: req.user._id,
          githubUsername: targetUsername,
          invitationStatus: "Invitation Failed",
          lastError:
            "Creator's GitHub authorization expired or was revoked. Please reconnect GitHub.",
        },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
      );

      return res.status(401).json({
        success: false,
        message:
          "Your GitHub authorization expired or was revoked. Please reconnect your GitHub account.",
        invitation: formatInvitationSummary(failedInvite, targetUsername),
      });
    }

    if (collabCheck.isCollaborator) {
      const alreadyInvite = await GitHubInvitation.findOneAndUpdate(
        { project: project._id, member: student._id },
        {
          invitedBy: req.user._id,
          githubUsername: targetUsername,
          invitationStatus: "Already Collaborator",
          lastError: "",
          invitedAt: new Date(),
        },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
      );

      return res.status(200).json({
        success: true,
        message: `@${targetUsername} is already a collaborator on ${owner}/${repo}`,
        invitation: formatInvitationSummary(alreadyInvite, targetUsername),
      });
    }

    // 8. Send GitHub collaborator invitation (contributor / push access only)
    const inviteResult = await inviteCollaborator(
      accessToken,
      owner,
      repo,
      targetUsername
    );

    if (inviteResult.status === 201) {
      const savedInvite = await GitHubInvitation.findOneAndUpdate(
        { project: project._id, member: student._id },
        {
          invitedBy: req.user._id,
          githubUsername: targetUsername,
          invitationId: inviteResult.data?.id ? String(inviteResult.data.id) : "",
          invitationStatus: "Invitation Pending",
          lastError: "",
          invitedAt: new Date(),
        },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
      );

      return res.status(201).json({
        success: true,
        message: `GitHub collaborator invitation sent to @${targetUsername}`,
        invitation: formatInvitationSummary(savedInvite, targetUsername),
      });
    }

    if (inviteResult.status === 204) {
      const alreadyInvite = await GitHubInvitation.findOneAndUpdate(
        { project: project._id, member: student._id },
        {
          invitedBy: req.user._id,
          githubUsername: targetUsername,
          invitationStatus: "Already Collaborator",
          lastError: "",
          invitedAt: new Date(),
        },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
      );

      return res.status(200).json({
        success: true,
        message: `@${targetUsername} is already a collaborator on ${owner}/${repo}`,
        invitation: formatInvitationSummary(alreadyInvite, targetUsername),
      });
    }

    // Handle GitHub rejection / failure cleanly without falsely reporting success
    let failureReason =
      inviteResult.data?.message ||
      `GitHub rejected the invitation (HTTP ${inviteResult.status})`;

    if (inviteResult.status === 401) {
      creator.githubConnected = false;
      creator.githubConnectedAt = null;
      creator.githubAccessTokenEncrypted = "";
      await creator.save();
      failureReason =
        "Your GitHub authorization expired or was revoked. Please reconnect your GitHub account.";
    } else if (inviteResult.status === 404) {
      failureReason = `GitHub repository "${owner}/${repo}" or user "@${targetUsername}" was not found, or your connected GitHub App does not have access to this repository.`;
    } else if (inviteResult.status === 403) {
      failureReason =
        inviteResult.data?.message?.toLowerCase().includes("rate limit")
          ? "GitHub API rate limit exceeded. Please try again shortly."
          : "Insufficient repository permissions to invite collaborators.";
    }

    const failedRecord = await GitHubInvitation.findOneAndUpdate(
      { project: project._id, member: student._id },
      {
        invitedBy: req.user._id,
        githubUsername: targetUsername,
        invitationStatus: "Invitation Failed",
        lastError: failureReason,
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );

    const httpStatus =
      inviteResult.status === 401 ||
      inviteResult.status === 403 ||
      inviteResult.status === 404 ||
      inviteResult.status === 429
        ? inviteResult.status
        : 400;

    return res.status(httpStatus).json({
      success: false,
      message: failureReason,
      invitation: formatInvitationSummary(failedRecord, targetUsername),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Refresh GitHub collaborator status for accepted project members
 * @route   POST /api/projects/:projectId/github/refresh
 * @access  Private (Creator or Accepted Member)
 */
export const refreshGithubAccessStatus = async (req, res, next) => {
  try {
    const { memberId } = refreshGithubStatusSchema.parse(req.body || {});
    const project = req.workspaceProject;

    if (!project.githubRepoOwner || !project.githubRepoName) {
      return res.status(400).json({
        success: false,
        message: "This project does not have a GitHub repository linked.",
      });
    }

    if (!isGithubAppConfigured()) {
      return res.status(200).json({
        success: true,
        refreshed: false,
        message:
          "GitHub App is not configured. Status refresh requires an active GitHub App connection.",
      });
    }

    const creator = await User.findById(project.creator._id).select(
      "+githubAccessTokenEncrypted"
    );

    if (!creator?.githubConnected || !creator.githubAccessTokenEncrypted) {
      return res.status(200).json({
        success: true,
        refreshed: false,
        message:
          "Project creator has not connected a GitHub account for automatic status checks.",
      });
    }

    const accessToken = decryptText(creator.githubAccessTokenEncrypted);

    // Members may only refresh their own status; creators can refresh one or all accepted members
    const acceptedQuery = {
      project: project._id,
      status: "Accepted",
    };

    if (req.workspaceRole === "member") {
      acceptedQuery.applicant = req.user._id;
    } else if (memberId) {
      acceptedQuery.applicant = memberId;
    }

    const acceptedRequests = await JoinRequest.find(acceptedQuery).populate(
      "applicant",
      "name githubUsername"
    );

    let updatedCount = 0;

    for (const reqDoc of acceptedRequests) {
      const member = reqDoc.applicant;
      if (!member?.githubUsername) continue;

      const collabCheck = await checkCollaborator(
        accessToken,
        project.githubRepoOwner,
        project.githubRepoName,
        member.githubUsername
      );

      if (collabCheck.status === 401) {
        creator.githubConnected = false;
        creator.githubConnectedAt = null;
        creator.githubAccessTokenEncrypted = "";
        await creator.save();

        return res.status(401).json({
          success: false,
          message:
            "Creator's GitHub authorization expired or was revoked. Please reconnect GitHub.",
        });
      }

      const existing = await GitHubInvitation.findOne({
        project: project._id,
        member: member._id,
      });

      if (collabCheck.isCollaborator) {
        const nextStatus =
          existing &&
          ["Invitation Pending", "Manual Action Required"].includes(
            existing.invitationStatus
          )
            ? "Invitation Accepted"
            : existing?.invitationStatus === "Invitation Accepted"
            ? "Invitation Accepted"
            : "Already Collaborator";

        await GitHubInvitation.findOneAndUpdate(
          { project: project._id, member: member._id },
          {
            invitedBy: creator._id,
            githubUsername: member.githubUsername,
            invitationStatus: nextStatus,
            lastError: "",
          },
          { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
        );
        updatedCount += 1;
      } else if (collabCheck.status === 404) {
        const pendingInvite = await findPendingRepoInvitation(
          accessToken,
          project.githubRepoOwner,
          project.githubRepoName,
          member.githubUsername
        );

        if (pendingInvite) {
          await GitHubInvitation.findOneAndUpdate(
            { project: project._id, member: member._id },
            {
              invitedBy: creator._id,
              githubUsername: member.githubUsername,
              invitationId: String(pendingInvite.id),
              invitationStatus: "Invitation Pending",
              lastError: "",
            },
            { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
          );
          updatedCount += 1;
        }
      }
    }

    res.status(200).json({
      success: true,
      refreshed: true,
      updatedCount,
      message: "GitHub collaborator statuses refreshed.",
    });
  } catch (error) {
    next(error);
  }
};

import mongoose from "mongoose";
import Project from "../models/Project.js";
import JoinRequest from "../models/JoinRequest.js";

/**
 * Verify that the authenticated user is either the project creator
 * or a student with an Accepted JoinRequest for this project.
 */
export const authorizeWorkspaceAccess = async (req, res, next) => {
  try {
    const projectId = req.params.projectId || req.params.id;

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID format",
      });
    }

    const project = await Project.findById(projectId).populate(
      "creator",
      "name email skills bio githubUsername githubConnected githubConnectedAt"
    );

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    const userId = req.user._id.toString();
    const creatorId = project.creator?._id?.toString();

    if (creatorId === userId) {
      req.workspaceProject = project;
      req.workspaceRole = "creator";
      return next();
    }

    const acceptedMembership = await JoinRequest.findOne({
      project: project._id,
      applicant: req.user._id,
      status: "Accepted",
    });

    if (!acceptedMembership) {
      return res.status(403).json({
        success: false,
        message:
          "Access denied. Only the project creator and accepted team members can access this workspace.",
      });
    }

    req.workspaceProject = project;
    req.workspaceRole = "member";
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Restrict an already-authorized workspace route to the project creator only.
 */
export const authorizeWorkspaceCreator = (req, res, next) => {
  if (req.workspaceRole !== "creator") {
    return res.status(403).json({
      success: false,
      message: "Only the project creator can perform this action",
    });
  }
  next();
};

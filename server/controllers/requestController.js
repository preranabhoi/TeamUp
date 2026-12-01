import Project from "../models/Project.js";
import JoinRequest from "../models/JoinRequest.js";
import {
  sendNewJoinRequestEmail,
  sendRequestAcceptedEmail,
  sendRequestRejectedEmail,
} from "../services/emailService.js";
import {
  createNotification,
  notifyProjectMembers,
} from "../services/notificationService.js";
import {
  createRequestSchema,
  updateRequestStatusSchema,
} from "../validators/requestValidator.js";

/**
 * @desc    Apply to join an Open project
 * @route   POST /api/requests
 * @access  Private
 */
export const createJoinRequest = async (req, res, next) => {
  try {
    const { projectId, message } = createRequestSchema.parse(req.body);

    const project = await Project.findById(projectId).populate(
      "creator",
      "name email"
    );
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    if (project.status !== "Open") {
      return res.status(400).json({
        success: false,
        message: "This project is closed and no longer accepting requests",
      });
    }

    if (project.creator._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot apply to your own project",
      });
    }

    const existingRequest = await JoinRequest.findOne({
      project: project._id,
      applicant: req.user._id,
    });
    if (existingRequest) {
      return res.status(409).json({
        success: false,
        message: "You have already applied to this project",
      });
    }

    const acceptedCount = await JoinRequest.countDocuments({
      project: project._id,
      status: "Accepted",
    });
    const currentTeamSize = 1 + acceptedCount;

    if (currentTeamSize >= project.teamSize) {
      return res.status(400).json({
        success: false,
        message: "Project team is already at full capacity",
      });
    }

    const joinRequest = await JoinRequest.create({
      project: project._id,
      applicant: req.user._id,
      message,
      status: "Pending",
    });

    // Persistent in-app + real-time notification for project creator
    await createNotification({
      recipientId: project.creator._id,
      actorId: req.user._id,
      projectId: project._id,
      type: "NEW_JOIN_REQUEST",
      title: "New join request",
      message: `${req.user.name} applied to join "${project.title}".`,
    });

    // Email notification (non-blocking for DB persistence, returns explicit emailStatus)
    const emailResult = await sendNewJoinRequestEmail({
      creatorEmail: project.creator.email,
      creatorName: project.creator.name,
      applicantName: req.user.name,
      projectTitle: project.title,
      projectId: project._id,
    });

    res.status(201).json({
      success: true,
      message: "Join request submitted successfully",
      request: joinRequest,
      emailStatus: emailResult.status,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all applications submitted by the logged-in student
 * @route   GET /api/requests/mine
 * @access  Private
 */
export const getMyRequests = async (req, res, next) => {
  try {
    const requests = await JoinRequest.find({ applicant: req.user._id })
      .populate({
        path: "project",
        select:
          "title description category requiredSkills teamSize status creator createdAt",
        populate: {
          path: "creator",
          select: "name email",
        },
      })
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      requests,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all join requests for a specific project (creator only)
 * @route   GET /api/requests/project/:projectId
 * @access  Private
 */
export const getProjectRequests = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    if (project.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message:
          "Only the project creator can view applications for this project",
      });
    }

    const requests = await JoinRequest.find({ project: project._id })
      .populate("applicant", "name email skills bio githubUsername")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      requests,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Accept or reject a pending join request (creator only)
 * @route   PATCH /api/requests/:requestId/status
 * @access  Private
 */
export const updateRequestStatus = async (req, res, next) => {
  try {
    const { status } = updateRequestStatusSchema.parse(req.body);

    const joinRequest = await JoinRequest.findById(req.params.requestId)
      .populate("project")
      .populate("applicant", "name email skills bio githubUsername");

    if (!joinRequest || !joinRequest.project) {
      return res.status(404).json({
        success: false,
        message: "Join request not found",
      });
    }

    const project = joinRequest.project;

    if (project.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message:
          "Only the project creator can manage applications for this project",
      });
    }

    if (joinRequest.status !== "Pending") {
      return res.status(400).json({
        success: false,
        message: `Only Pending requests can be updated (current status: ${joinRequest.status})`,
      });
    }

    let emailResult;

    if (status === "Accepted") {
      const acceptedCount = await JoinRequest.countDocuments({
        project: project._id,
        status: "Accepted",
      });
      const currentTeamSize = 1 + acceptedCount;

      if (currentTeamSize >= project.teamSize) {
        return res.status(400).json({
          success: false,
          message:
            "Cannot accept request: project has already reached full team capacity",
        });
      }

      joinRequest.status = "Accepted";
      await joinRequest.save();

      // Close project automatically once team reaches capacity
      if (currentTeamSize + 1 >= project.teamSize) {
        project.status = "Closed";
        await project.save();
      }

      // Notify accepted applicant + existing teammates
      await Promise.all([
        createNotification({
          recipientId: joinRequest.applicant._id,
          actorId: req.user._id,
          projectId: project._id,
          type: "APPLICATION_ACCEPTED",
          title: "Application accepted!",
          message: `You were accepted into "${project.title}". Open the workspace to collaborate.`,
        }),
        notifyProjectMembers({
          project,
          actorId: req.user._id,
          excludeUserIds: [joinRequest.applicant._id],
          type: "TEAM_MEMBER_ADDED",
          title: "New teammate joined",
          message: `${joinRequest.applicant.name} joined "${project.title}".`,
        }),
      ]);

      emailResult = await sendRequestAcceptedEmail({
        applicantEmail: joinRequest.applicant.email,
        applicantName: joinRequest.applicant.name,
        projectTitle: project.title,
        projectId: project._id,
      });
    } else {
      joinRequest.status = "Rejected";
      await joinRequest.save();

      await createNotification({
        recipientId: joinRequest.applicant._id,
        actorId: req.user._id,
        projectId: project._id,
        type: "APPLICATION_REJECTED",
        title: "Application status update",
        message: `Your request to join "${project.title}" was not accepted.`,
      });

      emailResult = await sendRequestRejectedEmail({
        applicantEmail: joinRequest.applicant.email,
        applicantName: joinRequest.applicant.name,
        projectTitle: project.title,
      });
    }

    res.status(200).json({
      success: true,
      message: `Application ${status.toLowerCase()} successfully`,
      request: joinRequest,
      projectStatus: project.status,
      emailStatus: emailResult.status,
    });
  } catch (error) {
    next(error);
  }
};

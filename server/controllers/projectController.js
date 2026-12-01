import Project from "../models/Project.js";
import JoinRequest from "../models/JoinRequest.js";
import GitHubInvitation from "../models/GitHubInvitation.js";
import ChatMessage from "../models/ChatMessage.js";
import ProjectFile from "../models/ProjectFile.js";
import Notification from "../models/Notification.js";
import {
  createProjectSchema,
  updateProjectSchema,
} from "../validators/projectValidator.js";
import { parseGithubRepoUrl } from "../utils/githubRepoParser.js";
import { notifyProjectMembers } from "../services/notificationService.js";
import { deleteStoredFile } from "../services/storageService.js";

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * @desc    Create a new project idea
 * @route   POST /api/projects
 * @access  Private
 */
export const createProject = async (req, res, next) => {
  try {
    const validatedData = createProjectSchema.parse(req.body);
    const repoMeta = parseGithubRepoUrl(validatedData.githubRepoUrl);

    const project = await Project.create({
      title: validatedData.title,
      description: validatedData.description,
      category: validatedData.category,
      requiredSkills: validatedData.requiredSkills,
      teamSize: validatedData.teamSize,
      creator: req.user._id,
      status: "Open",
      ...repoMeta,
    });

    await project.populate("creator", "name email skills bio");

    res.status(201).json({
      success: true,
      message: "Project created successfully",
      project,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Explore all projects with search, filtering, and pagination
 *          Note: Private workspace repository URLs are omitted from public listings.
 * @route   GET /api/projects
 * @access  Public
 */
export const getProjects = async (req, res, next) => {
  try {
    const { search, category, status, page = "1", limit = "10" } = req.query;

    const filter = {};

    if (typeof search === "string" && search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [{ title: searchRegex }, { requiredSkills: searchRegex }];
    }

    if (typeof category === "string" && category.trim()) {
      filter.category = category.trim();
    }

    if (typeof status === "string" && status.trim()) {
      filter.status = status.trim();
    }

    const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [projects, total] = await Promise.all([
      Project.find(filter)
        .select("-githubRepoUrl -githubRepoOwner -githubRepoName")
        .populate("creator", "name email skills bio")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Project.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      projects,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single public project details (repository URLs are restricted to workspace API)
 * @route   GET /api/projects/:id
 * @access  Public
 */
export const getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .select("-githubRepoUrl -githubRepoOwner -githubRepoName")
      .populate("creator", "name email skills bio");

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    const acceptedCount = await JoinRequest.countDocuments({
      project: project._id,
      status: "Accepted",
    });
    const currentTeamSize = 1 + acceptedCount;

    res.status(200).json({
      success: true,
      project: {
        ...project.toJSON(),
        currentTeamSize,
        availableSpots: Math.max(0, project.teamSize - currentTeamSize),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a project (creator only)
 * @route   PUT /api/projects/:id
 * @access  Private
 */
export const updateProject = async (req, res, next) => {
  try {
    const validatedData = updateProjectSchema.parse(req.body);

    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    if (project.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Only the project creator can update this project",
      });
    }

    const acceptedCount = await JoinRequest.countDocuments({
      project: project._id,
      status: "Accepted",
    });
    const currentTeamSize = 1 + acceptedCount;

    if (
      validatedData.teamSize !== undefined &&
      validatedData.teamSize < currentTeamSize
    ) {
      return res.status(400).json({
        success: false,
        message: `Team size cannot be less than current team members (${currentTeamSize})`,
      });
    }

    const targetTeamSize = validatedData.teamSize ?? project.teamSize;
    if (validatedData.status === "Open" && currentTeamSize >= targetTeamSize) {
      return res.status(400).json({
        success: false,
        message: "Cannot set status to Open because the team is at full capacity",
      });
    }

    const { githubRepoUrl, ...otherUpdates } = validatedData;
    Object.assign(project, otherUpdates);

    if (githubRepoUrl !== undefined) {
      const repoMeta = parseGithubRepoUrl(githubRepoUrl);
      project.githubRepoUrl = repoMeta.githubRepoUrl;
      project.githubRepoOwner = repoMeta.githubRepoOwner;
      project.githubRepoName = repoMeta.githubRepoName;
    }

    await project.save();
    await project.populate("creator", "name email skills bio");

    // Notify accepted project members about project update
    if (acceptedCount > 0) {
      await notifyProjectMembers({
        project,
        actorId: req.user._id,
        type: "PROJECT_UPDATED",
        title: "Project details updated",
        message: `${req.user.name} updated "${project.title}".`,
      });
    }

    res.status(200).json({
      success: true,
      message: "Project updated successfully",
      project,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a project (creator only, blocked if accepted teammates exist)
 * @route   DELETE /api/projects/:id
 * @access  Private
 */
export const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    if (project.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Only the project creator can delete this project",
      });
    }

    const acceptedCount = await JoinRequest.countDocuments({
      project: project._id,
      status: "Accepted",
    });

    if (acceptedCount > 0) {
      return res.status(400).json({
        success: false,
        message:
          "Cannot delete project because it already has accepted team members",
      });
    }

    const files = await ProjectFile.find({ project: project._id });
    await Promise.all(files.map((f) => deleteStoredFile(f.storagePath)));

    await Promise.all([
      JoinRequest.deleteMany({ project: project._id }),
      GitHubInvitation.deleteMany({ project: project._id }),
      ChatMessage.deleteMany({ project: project._id }),
      ProjectFile.deleteMany({ project: project._id }),
      Notification.deleteMany({ project: project._id }),
    ]);
    await project.deleteOne();

    res.status(200).json({
      success: true,
      message: "Project deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

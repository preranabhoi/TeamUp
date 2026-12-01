import express from "express";
import {
  createProject,
  deleteProject,
  getProjectById,
  getProjects,
  updateProject,
} from "../controllers/projectController.js";
import {
  getProjectWorkspace,
  inviteMemberToGithub,
  refreshGithubAccessStatus,
} from "../controllers/workspaceController.js";
import { getProjectMessages } from "../controllers/chatController.js";
import {
  deleteProjectFile,
  downloadProjectFile,
  getProjectFiles,
  uploadProjectFile,
} from "../controllers/fileController.js";
import { protect } from "../middleware/authMiddleware.js";
import {
  authorizeWorkspaceAccess,
  authorizeWorkspaceCreator,
} from "../middleware/workspaceAuthMiddleware.js";
import { uploadSingleProjectFile } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.route("/").get(getProjects).post(protect, createProject);

router
  .route("/:id")
  .get(getProjectById)
  .put(protect, updateProject)
  .delete(protect, deleteProject);

// Authorized Project Workspace & GitHub Collaboration routes
router.get(
  "/:projectId/workspace",
  protect,
  authorizeWorkspaceAccess,
  getProjectWorkspace
);

router.post(
  "/:projectId/github/invite",
  protect,
  authorizeWorkspaceAccess,
  authorizeWorkspaceCreator,
  inviteMemberToGithub
);

router.post(
  "/:projectId/github/refresh",
  protect,
  authorizeWorkspaceAccess,
  refreshGithubAccessStatus
);

// Authorized Real-Time Chat History route
router.get(
  "/:projectId/messages",
  protect,
  authorizeWorkspaceAccess,
  getProjectMessages
);

// Authorized Secure File Sharing routes
router.post(
  "/:projectId/files",
  protect,
  authorizeWorkspaceAccess,
  uploadSingleProjectFile,
  uploadProjectFile
);

router.get(
  "/:projectId/files",
  protect,
  authorizeWorkspaceAccess,
  getProjectFiles
);

router.get(
  "/:projectId/files/:fileId/download",
  protect,
  authorizeWorkspaceAccess,
  downloadProjectFile
);

router.delete(
  "/:projectId/files/:fileId",
  protect,
  authorizeWorkspaceAccess,
  deleteProjectFile
);

export default router;

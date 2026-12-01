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
import { protect } from "../middleware/authMiddleware.js";
import {
  authorizeWorkspaceAccess,
  authorizeWorkspaceCreator,
} from "../middleware/workspaceAuthMiddleware.js";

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

export default router;

import express from "express";
import {
  connectGithub,
  disconnectGithub,
  getGithubStatus,
  githubCallback,
} from "../controllers/githubController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/connect", protect, connectGithub);
router.get("/callback", githubCallback);
router.get("/status", protect, getGithubStatus);
router.delete("/disconnect", protect, disconnectGithub);

export default router;

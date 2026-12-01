import express from "express";
import {
  createJoinRequest,
  getMyRequests,
  getProjectRequests,
  updateRequestStatus,
} from "../controllers/requestController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// All join-request routes require authentication
router.use(protect);

router.post("/", createJoinRequest);
router.get("/mine", getMyRequests);
router.get("/project/:projectId", getProjectRequests);
router.patch("/:requestId/status", updateRequestStatus);

export default router;

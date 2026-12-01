import mongoose from "mongoose";
import Project from "../models/Project.js";
import JoinRequest from "../models/JoinRequest.js";
import ChatMessage from "../models/ChatMessage.js";

const MAX_MESSAGE_LENGTH = 2000;

/**
 * Verify in MongoDB that a user is the creator or an Accepted member of a project.
 */
export const verifyProjectMembership = async (projectId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    return { allowed: false, reason: "Invalid project ID format" };
  }

  const project = await Project.findById(projectId).select("creator");
  if (!project) {
    return { allowed: false, reason: "Project not found" };
  }

  if (project.creator.toString() === String(userId)) {
    return { allowed: true, role: "creator" };
  }

  const accepted = await JoinRequest.findOne({
    project: project._id,
    applicant: userId,
    status: "Accepted",
  }).select("_id");

  if (!accepted) {
    return {
      allowed: false,
      reason: "Access denied. Only project creators and accepted members can participate in chat.",
    };
  }

  return { allowed: true, role: "member" };
};

/**
 * Register project chat Socket.IO event handlers for an authenticated socket.
 */
export const registerChatSocket = (io, socket) => {
  socket.on("chat:join", async (payload = {}, ack) => {
    try {
      const { projectId } = payload;
      const membership = await verifyProjectMembership(projectId, socket.userId);

      if (!membership.allowed) {
        socket.emit("chat:error", {
          projectId,
          message: membership.reason,
        });
        ack?.({ ok: false, message: membership.reason });
        return;
      }

      const roomName = `project:${projectId}`;
      await socket.join(roomName);

      socket.emit("chat:connected", {
        projectId,
        userId: socket.userId,
        role: membership.role,
      });
      ack?.({ ok: true, projectId, role: membership.role });
    } catch (error) {
      const msg = "Unable to join project chat room";
      socket.emit("chat:error", { message: msg });
      ack?.({ ok: false, message: msg });
    }
  });

  socket.on("chat:send", async (payload = {}, ack) => {
    try {
      const { projectId, message } = payload;

      // Re-verify membership in MongoDB before accepting every message
      const membership = await verifyProjectMembership(projectId, socket.userId);
      if (!membership.allowed) {
        socket.emit("chat:error", {
          projectId,
          message: membership.reason,
        });
        ack?.({ ok: false, message: membership.reason });
        return;
      }

      const trimmed = typeof message === "string" ? message.trim() : "";
      if (!trimmed) {
        const msg = "Message cannot be empty";
        socket.emit("chat:error", { projectId, message: msg });
        ack?.({ ok: false, message: msg });
        return;
      }

      if (trimmed.length > MAX_MESSAGE_LENGTH) {
        const msg = `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters`;
        socket.emit("chat:error", { projectId, message: msg });
        ack?.({ ok: false, message: msg });
        return;
      }

      // Ensure socket is joined to the room
      const roomName = `project:${projectId}`;
      if (!socket.rooms.has(roomName)) {
        await socket.join(roomName);
      }

      // Always use verified JWT user ID as sender (never trust client senderId)
      const savedMessage = await ChatMessage.create({
        project: projectId,
        sender: socket.user._id,
        message: trimmed,
      });

      await savedMessage.populate("sender", "name email githubUsername");

      io.to(roomName).emit("chat:message", {
        projectId,
        message: savedMessage,
      });

      ack?.({ ok: true, message: savedMessage });
    } catch (error) {
      const msg = "Failed to send message";
      socket.emit("chat:error", { message: msg });
      ack?.({ ok: false, message: msg });
    }
  });
};

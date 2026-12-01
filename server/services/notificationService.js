import Notification from "../models/Notification.js";
import JoinRequest from "../models/JoinRequest.js";

let ioInstance = null;

/**
 * Register the Socket.IO server instance so business logic can emit real-time notifications.
 */
export const setNotificationIo = (io) => {
  ioInstance = io;
};

/**
 * Create and persist a notification in MongoDB, then emit `notification:new`
 * to the recipient's personal room (`user:<recipientId>`).
 * Never notifies an actor about their own action.
 */
export const createNotification = async ({
  recipientId,
  actorId,
  projectId,
  type,
  title,
  message,
}) => {
  if (!recipientId || !actorId || !projectId) return null;
  if (String(recipientId) === String(actorId)) return null;

  const notification = await Notification.create({
    recipient: recipientId,
    actor: actorId,
    project: projectId,
    type,
    title,
    message,
  });

  await notification.populate([
    { path: "actor", select: "name email" },
    { path: "project", select: "title" },
  ]);

  if (ioInstance) {
    ioInstance.to(`user:${String(recipientId)}`).emit("notification:new", {
      notification,
    });
  }

  return notification;
};

/**
 * Notify all accepted members and the creator of a project, excluding the actor
 * and any explicitly excluded user IDs.
 */
export const notifyProjectMembers = async ({
  project,
  actorId,
  type,
  title,
  message,
  excludeUserIds = [],
}) => {
  if (!project?._id) return [];

  const acceptedRequests = await JoinRequest.find({
    project: project._id,
    status: "Accepted",
  }).select("applicant");

  const creatorId = project.creator?._id || project.creator;
  const excludedSet = new Set([
    String(actorId),
    ...excludeUserIds.map((id) => String(id)),
  ]);

  const recipientIds = new Set();
  if (creatorId && !excludedSet.has(String(creatorId))) {
    recipientIds.add(String(creatorId));
  }
  acceptedRequests.forEach((reqDoc) => {
    const memberId = String(reqDoc.applicant);
    if (!excludedSet.has(memberId)) {
      recipientIds.add(memberId);
    }
  });

  const created = await Promise.all(
    Array.from(recipientIds).map((recipientId) =>
      createNotification({
        recipientId,
        actorId,
        projectId: project._id,
        type,
        title,
        message,
      })
    )
  );

  return created.filter(Boolean);
};

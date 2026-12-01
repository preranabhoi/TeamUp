import mongoose from "mongoose";

export const GITHUB_INVITATION_STATUSES = [
  "Not Invited",
  "Invitation Pending",
  "Already Collaborator",
  "Invitation Accepted",
  "Invitation Failed",
  "Manual Action Required",
];

const githubInvitationSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    githubUsername: {
      type: String,
      trim: true,
      default: "",
    },
    invitationId: {
      type: String,
      default: "",
    },
    invitationStatus: {
      type: String,
      enum: GITHUB_INVITATION_STATUSES,
      default: "Not Invited",
    },
    lastError: {
      type: String,
      default: "",
    },
    invitedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Prevent duplicate GitHub invitation records for the same member on the same project
githubInvitationSchema.index({ project: 1, member: 1 }, { unique: true });

const GitHubInvitation = mongoose.model(
  "GitHubInvitation",
  githubInvitationSchema
);

export default GitHubInvitation;

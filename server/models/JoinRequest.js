import mongoose from "mongoose";

export const REQUEST_STATUSES = ["Pending", "Accepted", "Rejected"];

const joinRequestSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    message: {
      type: String,
      required: [true, "Application message is required"],
      trim: true,
      maxlength: [1000, "Message cannot exceed 1000 characters"],
    },
    status: {
      type: String,
      enum: REQUEST_STATUSES,
      default: "Pending",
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

// Prevent the same student from applying twice to the same project
joinRequestSchema.index({ project: 1, applicant: 1 }, { unique: true });

const JoinRequest = mongoose.model("JoinRequest", joinRequestSchema);

export default JoinRequest;

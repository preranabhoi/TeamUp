import mongoose from "mongoose";

const projectFileSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    originalName: {
      type: String,
      required: true,
      trim: true,
    },
    storedName: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
    },
    storagePath: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.storagePath;
        delete ret.storedName;
        delete ret.__v;
        return ret;
      },
    },
  }
);

projectFileSchema.index({ project: 1, createdAt: -1 });

const ProjectFile = mongoose.model("ProjectFile", projectFileSchema);

export default ProjectFile;

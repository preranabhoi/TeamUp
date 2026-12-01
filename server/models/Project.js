import mongoose from "mongoose";

export const PROJECT_CATEGORIES = [
  "Technology",
  "Business",
  "Design",
  "Research",
  "Social Impact",
  "Other",
];

export const PROJECT_STATUSES = ["Open", "Closed"];

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Project title is required"],
      trim: true,
      maxlength: [120, "Title cannot exceed 120 characters"],
    },
    description: {
      type: String,
      required: [true, "Project description is required"],
      trim: true,
      maxlength: [3000, "Description cannot exceed 3000 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: PROJECT_CATEGORIES,
        message: `Category must be one of: ${PROJECT_CATEGORIES.join(", ")}`,
      },
    },
    requiredSkills: {
      type: [String],
      default: [],
    },
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    teamSize: {
      type: Number,
      required: [true, "Team size is required"],
      min: [2, "Team size must be at least 2 (creator plus at least 1 teammate)"],
      max: [50, "Team size cannot exceed 50"],
    },
    status: {
      type: String,
      enum: PROJECT_STATUSES,
      default: "Open",
    },
    githubRepoUrl: {
      type: String,
      trim: true,
      default: "",
    },
    githubRepoOwner: {
      type: String,
      trim: true,
      default: "",
    },
    githubRepoName: {
      type: String,
      trim: true,
      default: "",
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

const Project = mongoose.model("Project", projectSchema);

export default Project;

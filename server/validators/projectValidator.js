import { z } from "zod";
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from "../models/Project.js";
import { parseGithubRepoUrl } from "../utils/githubRepoParser.js";

const githubRepoUrlField = z
  .string({ error: "GitHub repository URL must be a string" })
  .trim()
  .superRefine((val, ctx) => {
    if (!val) return;
    try {
      parseGithubRepoUrl(val);
    } catch (error) {
      ctx.addIssue({
        code: "custom",
        message: error.message,
      });
    }
  });

export const createProjectSchema = z.object({
  title: z
    .string({ error: "Title is required and must be a string" })
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(120, "Title cannot exceed 120 characters"),
  description: z
    .string({ error: "Description is required and must be a string" })
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(3000, "Description cannot exceed 3000 characters"),
  category: z.enum(PROJECT_CATEGORIES, {
    error: `Category must be one of: ${PROJECT_CATEGORIES.join(", ")}`,
  }),
  requiredSkills: z
    .array(z.string().trim().min(1, "Skill cannot be empty"))
    .optional()
    .default([]),
  teamSize: z
    .number({ error: "Team size is required and must be a number" })
    .int("Team size must be a whole number")
    .min(2, "Team size must be at least 2")
    .max(50, "Team size cannot exceed 50"),
  githubRepoUrl: githubRepoUrlField.optional().default(""),
});

export const updateProjectSchema = z
  .object({
    title: z
      .string({ error: "Title must be a string" })
      .trim()
      .min(3, "Title must be at least 3 characters")
      .max(120, "Title cannot exceed 120 characters")
      .optional(),
    description: z
      .string({ error: "Description must be a string" })
      .trim()
      .min(10, "Description must be at least 10 characters")
      .max(3000, "Description cannot exceed 3000 characters")
      .optional(),
    category: z
      .enum(PROJECT_CATEGORIES, {
        error: `Category must be one of: ${PROJECT_CATEGORIES.join(", ")}`,
      })
      .optional(),
    requiredSkills: z
      .array(z.string().trim().min(1, "Skill cannot be empty"))
      .optional(),
    teamSize: z
      .number({ error: "Team size must be a number" })
      .int("Team size must be a whole number")
      .min(2, "Team size must be at least 2")
      .max(50, "Team size cannot exceed 50")
      .optional(),
    status: z
      .enum(PROJECT_STATUSES, {
        error: `Status must be one of: ${PROJECT_STATUSES.join(", ")}`,
      })
      .optional(),
    githubRepoUrl: githubRepoUrlField.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Please provide at least one field to update",
  });

import { z } from "zod";
import { GITHUB_USERNAME_REGEX } from "../utils/githubRepoParser.js";

const githubUsernameField = z
  .string({ error: "GitHub username must be a string" })
  .trim()
  .refine(
    (val) => val === "" || GITHUB_USERNAME_REGEX.test(val),
    "GitHub username must be 1–39 characters using letters, numbers, or single hyphens (no @ symbol)"
  );

export const registerSchema = z.object({
  name: z
    .string({ error: "Name is required and must be a string" })
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name cannot exceed 80 characters"),
  email: z
    .string({ error: "Email is required and must be a string" })
    .trim()
    .toLowerCase()
    .email("Please provide a valid email address"),
  password: z
    .string({ error: "Password is required and must be a string" })
    .min(6, "Password must be at least 6 characters")
    .max(100, "Password cannot exceed 100 characters"),
  skills: z
    .array(z.string().trim().min(1, "Skill cannot be empty"))
    .optional()
    .default([]),
  bio: z
    .string()
    .trim()
    .max(500, "Bio cannot exceed 500 characters")
    .optional()
    .default(""),
  githubUsername: githubUsernameField.optional().default(""),
});

export const loginSchema = z.object({
  email: z
    .string({ error: "Email is required and must be a string" })
    .trim()
    .toLowerCase()
    .email("Please provide a valid email address"),
  password: z
    .string({ error: "Password is required and must be a string" })
    .min(1, "Password is required"),
});

export const updateProfileSchema = z
  .object({
    name: z
      .string({ error: "Name must be a string" })
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(80, "Name cannot exceed 80 characters")
      .optional(),
    skills: z
      .array(z.string().trim().min(1, "Skill cannot be empty"))
      .optional(),
    bio: z
      .string({ error: "Bio must be a string" })
      .trim()
      .max(500, "Bio cannot exceed 500 characters")
      .optional(),
    githubUsername: githubUsernameField.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Please provide at least one profile field to update",
  });

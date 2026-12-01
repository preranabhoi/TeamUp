import { z } from "zod";
import mongoose from "mongoose";

export const inviteMemberSchema = z.object({
  memberId: z
    .string({ error: "memberId is required and must be a string" })
    .trim()
    .refine((val) => mongoose.Types.ObjectId.isValid(val), {
      message: "Invalid memberId format",
    }),
  mode: z.enum(["auto", "manual"]).optional().default("auto"),
});

export const refreshGithubStatusSchema = z.object({
  memberId: z
    .string()
    .trim()
    .refine((val) => mongoose.Types.ObjectId.isValid(val), {
      message: "Invalid memberId format",
    })
    .optional(),
});

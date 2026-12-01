import { z } from "zod";
import mongoose from "mongoose";

export const createRequestSchema = z.object({
  projectId: z
    .string({ error: "projectId is required and must be a string" })
    .trim()
    .refine((val) => mongoose.Types.ObjectId.isValid(val), {
      message: "Invalid projectId format",
    }),
  message: z
    .string({ error: "Application message is required and must be a string" })
    .trim()
    .min(5, "Message must be at least 5 characters")
    .max(1000, "Message cannot exceed 1000 characters"),
});

export const updateRequestStatusSchema = z.object({
  status: z.enum(["Accepted", "Rejected"], {
    error: "Status must be either 'Accepted' or 'Rejected'",
  }),
});

// ============================================
// Comment Validation Schemas
// ============================================

import { z } from "zod";

export const createCommentSchema = z.object({
  body: z
    .string()
    .min(1, "Comment cannot be empty")
    .max(10000, "Comment is too long"),
  parent_id: z.string().uuid().nullable().optional(),
});

export const updateCommentSchema = z.object({
  body: z.string().min(1).max(10000),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type UpdateCommentInput = z.infer<typeof updateCommentSchema>;

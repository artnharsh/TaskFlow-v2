// ============================================
// Task Validation Schemas
// ============================================

import { z } from "zod";

export const createTaskSchema = z.object({
  title: z
    .string()
    .min(1, "Task title is required")
    .max(200, "Title is too long"),
  description: z.string().max(5000).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  column_id: z.string().uuid("Invalid column ID"),
  assignee_id: z.string().uuid().nullable().optional(),
  due_date: z.string().datetime().nullable().optional(),
  label_ids: z.array(z.string().uuid()).max(8).optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).nullable().optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  assignee_id: z.string().uuid().nullable().optional(),
  due_date: z.string().datetime().nullable().optional(),
  milestone_id: z.string().uuid().nullable().optional(),
});

export const moveTaskSchema = z.object({
  column_id: z.string().uuid("Invalid column ID"),
  position: z.number().min(0, "Position must be non-negative"),
});

export const createSubtaskSchema = z.object({
  title: z
    .string()
    .min(1, "Subtask title is required")
    .max(200, "Title is too long"),
});

export const updateSubtaskSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  is_completed: z.boolean().optional(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type MoveTaskInput = z.infer<typeof moveTaskSchema>;
export type CreateSubtaskInput = z.infer<typeof createSubtaskSchema>;
export type UpdateSubtaskInput = z.infer<typeof updateSubtaskSchema>;

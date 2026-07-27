// ============================================
// Task Priorities
// ============================================

import type { TaskPriority } from "@taskflow/types";

export interface PriorityMeta {
  value: TaskPriority;
  label: string;
  color: string;
}

export const TASK_PRIORITIES: PriorityMeta[] = [
  { value: "low", label: "Low", color: "var(--color-priority-low)" },
  { value: "medium", label: "Medium", color: "var(--color-priority-medium)" },
  { value: "high", label: "High", color: "var(--color-priority-high)" },
  { value: "urgent", label: "Urgent", color: "var(--color-priority-urgent)" },
] as const;

export const priorityMeta = (value: string): PriorityMeta =>
  TASK_PRIORITIES.find((p) => p.value === value) ?? TASK_PRIORITIES[1]!;

/** Pastel accents for kanban columns — Linear/Notion-style */
export const COLUMN_ACCENTS = [
  { dot: "#f43f5e", soft: "rgba(244, 63, 94, 0.06)", ring: "rgba(244, 63, 94, 0.22)" },
  { dot: "#f59e0b", soft: "rgba(245, 158, 11, 0.07)", ring: "rgba(245, 158, 11, 0.24)" },
  { dot: "#0ea5e9", soft: "rgba(14, 165, 233, 0.06)", ring: "rgba(14, 165, 233, 0.22)" },
  { dot: "#8b5cf6", soft: "rgba(139, 92, 246, 0.06)", ring: "rgba(139, 92, 246, 0.22)" },
  { dot: "#10b981", soft: "rgba(16, 185, 129, 0.06)", ring: "rgba(16, 185, 129, 0.22)" },
  { dot: "#ec4899", soft: "rgba(236, 72, 153, 0.06)", ring: "rgba(236, 72, 153, 0.22)" },
] as const;

export type ColumnAccent = (typeof COLUMN_ACCENTS)[number];

export const columnAccent = (index: number = 0): ColumnAccent =>
  COLUMN_ACCENTS[((index % COLUMN_ACCENTS.length) + COLUMN_ACCENTS.length) % COLUMN_ACCENTS.length]!;

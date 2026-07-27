// ============================================
// Task Types & Extensions
// ============================================

import type { UserPublic } from "./user";
import type { Label } from "./label";

export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type TaskSource = "manual" | "ai_generated" | "ai_breakdown" | "recurring";
export type DependencyType = "blocks" | "blocked_by";
export type MilestoneStatus = "open" | "completed" | "cancelled";
export type ApprovalStatus = "pending" | "approved" | "rejected";

export interface Task {
  id: string;
  board_id: string;
  column_id: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  due_date: string | null;
  assignee_id: string | null;
  position: number;
  created_by: string;
  source: TaskSource;
  milestone_id: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

/** Task with eager-loaded relations — used in kanban cards */
export interface TaskWithRelations extends Task {
  assignee: UserPublic | null;
  labels: Label[];
  subtasks: Subtask[];
  comment_count: number;
  attachment_count: number;
}

export interface Subtask {
  id: string;
  task_id: string;
  title: string;
  is_completed: boolean;
  position: number;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface TaskDependency {
  id: string;
  task_id: string;
  depends_on_id: string;
  type: DependencyType;
  created_at: string;
}

export interface TaskRecurrence {
  id: string;
  board_id: string;
  template_task_id: string;
  rrule: string;
  next_run_at: string;
  last_run_at: string | null;
  is_active: boolean;
  created_by: string;
  created_at: string;
}

export interface Milestone {
  id: string;
  board_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  status: MilestoneStatus;
  created_by: string;
  created_at: string;
  completed_at: string | null;
}

export interface TaskVersion {
  id: string;
  task_id: string;
  version_number: number;
  snapshot: Record<string, unknown>;
  changed_fields: string[] | null;
  changed_by: string;
  created_at: string;
}

export interface Approval {
  id: string;
  task_id: string;
  requested_by: string;
  approver_id: string;
  status: ApprovalStatus;
  comment: string | null;
  requested_at: string;
  responded_at: string | null;
}

export interface CustomFieldDefinition {
  id: string;
  board_id: string;
  name: string;
  field_type: "text" | "number" | "date" | "select" | "checkbox";
  options: string[] | null;
  position: number;
  is_required: boolean;
  created_at: string;
}

export interface CustomFieldValue {
  id: string;
  task_id: string;
  field_id: string;
  value: unknown;
  updated_at: string;
}

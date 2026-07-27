// ============================================
// Analytics Types
// ============================================

export interface TaskTransition {
  id: string;
  task_id: string;
  board_id: string;
  from_column_id: string | null;
  to_column_id: string;
  moved_by: string;
  transitioned_at: string;
}

export interface Activity {
  id: string;
  board_id: string;
  user_id: string;
  action: string;
  message: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface BoardAnalytics {
  total_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
  avg_cycle_time_hours: number | null;
  tasks_by_priority: Record<string, number>;
  tasks_by_column: Record<string, number>;
  velocity_last_7_days: number;
  velocity_last_30_days: number;
}

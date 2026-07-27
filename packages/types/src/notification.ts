// ============================================
// Notification Types
// ============================================

export type NotificationType =
  | "mention"
  | "assignment"
  | "comment"
  | "due_soon"
  | "approval"
  | "system";

export interface NotificationMetadata {
  entity_type?: string;
  entity_id?: string;
  board_id?: string;
  task_id?: string;
  [key: string]: unknown;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string | null;
  metadata: NotificationMetadata | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

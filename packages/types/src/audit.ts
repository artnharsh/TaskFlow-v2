// ============================================
// Audit Log Types
// ============================================

export type AuditTargetType = "board" | "task" | "user" | "role";

export interface AuditLog {
  id: string;
  user_id: string;
  action: string;
  target_type: AuditTargetType;
  target_id: string | null;
  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}

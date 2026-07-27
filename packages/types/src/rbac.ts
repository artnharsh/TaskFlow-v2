// ============================================
// RBAC Types — Roles & Permissions
// ============================================

export type RoleName = "owner" | "admin" | "editor" | "viewer";

export interface Role {
  id: string;
  name: RoleName;
  description: string | null;
  is_default: boolean;
  created_at: string;
}

export interface Permission {
  id: string;
  action: string;
  description: string | null;
}

export interface RolePermission {
  role_id: string;
  permission_id: string;
}

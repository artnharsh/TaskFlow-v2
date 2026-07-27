// ============================================
// Board & Membership Types
// ============================================

import type { RoleName } from "./rbac";
import type { UserPublic } from "./user";

export interface Board {
  id: string;
  title: string;
  description: string | null;
  color: string | null;
  owner_id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

/** Board with computed relations — used in list/detail views */
export interface BoardWithMeta extends Board {
  owner: UserPublic;
  members: BoardMemberWithUser[];
  task_count?: number;
  column_count?: number;
}

export interface BoardMember {
  board_id: string;
  user_id: string;
  role_id: string;
  joined_at: string;
}

export interface BoardMemberWithUser extends BoardMember {
  user: UserPublic;
  role_name: RoleName;
}

export interface Column {
  id: string;
  board_id: string;
  title: string;
  position: number;
  created_at: string;
  deleted_at: string | null;
}

export interface ColumnWithTasks extends Column {
  tasks: import("./task").Task[];
}

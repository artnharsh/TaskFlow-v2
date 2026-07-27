// ============================================
// RBAC Constants — Roles & Permissions
// ============================================

import type { RoleName } from "@taskflow/types";

/** All valid board role names */
export const BOARD_ROLES: RoleName[] = ["owner", "admin", "editor", "viewer"];

/** Human-readable role labels */
export const ROLE_LABELS: Record<RoleName, string> = {
  owner: "Owner",
  admin: "Admin",
  editor: "Editor",
  viewer: "Viewer",
};

/** Granular permission actions — checked by the RBAC middleware */
export const PERMISSIONS = {
  // Board
  BOARD_CREATE: "board:create",
  BOARD_UPDATE: "board:update",
  BOARD_DELETE: "board:delete",
  BOARD_VIEW: "board:view",

  // Members
  MEMBER_INVITE: "member:invite",
  MEMBER_REMOVE: "member:remove",
  MEMBER_UPDATE_ROLE: "member:update_role",

  // Columns
  COLUMN_CREATE: "column:create",
  COLUMN_UPDATE: "column:update",
  COLUMN_DELETE: "column:delete",
  COLUMN_REORDER: "column:reorder",

  // Tasks
  TASK_CREATE: "task:create",
  TASK_UPDATE: "task:update",
  TASK_DELETE: "task:delete",
  TASK_MOVE: "task:move",
  TASK_ASSIGN: "task:assign",

  // Labels
  LABEL_CREATE: "label:create",
  LABEL_UPDATE: "label:update",
  LABEL_DELETE: "label:delete",

  // Comments
  COMMENT_CREATE: "comment:create",
  COMMENT_UPDATE: "comment:update",
  COMMENT_DELETE: "comment:delete",

  // Attachments
  ATTACHMENT_UPLOAD: "attachment:upload",
  ATTACHMENT_DELETE: "attachment:delete",

  // AI
  AI_GENERATE: "ai:generate",
  AI_INSIGHTS: "ai:insights",

  // Analytics
  ANALYTICS_VIEW: "analytics:view",

  // Audit
  AUDIT_VIEW: "audit:view",
} as const;

export type PermissionAction = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/** Default permissions per role */
export const ROLE_PERMISSIONS: Record<RoleName, PermissionAction[]> = {
  owner: Object.values(PERMISSIONS),
  admin: Object.values(PERMISSIONS).filter(
    (p) => p !== PERMISSIONS.BOARD_DELETE
  ),
  editor: [
    PERMISSIONS.BOARD_VIEW,
    PERMISSIONS.TASK_CREATE,
    PERMISSIONS.TASK_UPDATE,
    PERMISSIONS.TASK_MOVE,
    PERMISSIONS.TASK_ASSIGN,
    PERMISSIONS.COLUMN_CREATE,
    PERMISSIONS.COLUMN_UPDATE,
    PERMISSIONS.COLUMN_REORDER,
    PERMISSIONS.LABEL_CREATE,
    PERMISSIONS.LABEL_UPDATE,
    PERMISSIONS.COMMENT_CREATE,
    PERMISSIONS.COMMENT_UPDATE,
    PERMISSIONS.ATTACHMENT_UPLOAD,
    PERMISSIONS.AI_GENERATE,
    PERMISSIONS.ANALYTICS_VIEW,
  ],
  viewer: [
    PERMISSIONS.BOARD_VIEW,
    PERMISSIONS.COMMENT_CREATE,
    PERMISSIONS.ANALYTICS_VIEW,
  ],
};

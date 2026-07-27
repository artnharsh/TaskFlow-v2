// ============================================
// Socket.IO Event Name Constants
// ============================================

export const SOCKET_EVENTS = {
  // Client → Server
  BOARD_JOIN: "board:join",
  BOARD_LEAVE: "board:leave",
  TASK_MOVE: "task:move",
  PRESENCE_HEARTBEAT: "presence:heartbeat",

  // Server → Client
  TASK_CREATED: "task:created",
  TASK_UPDATED: "task:updated",
  TASK_DELETED: "task:deleted",
  TASK_MOVED: "task:moved",
  COLUMN_CREATED: "column:created",
  COLUMN_UPDATED: "column:updated",
  COLUMN_DELETED: "column:deleted",
  COLUMN_REORDERED: "column:reordered",
  MEMBER_JOINED: "member:joined",
  MEMBER_LEFT: "member:left",
  NOTIFICATION_NEW: "notification:new",
  PRESENCE_UPDATE: "presence:update",
} as const;

export type SocketEventName = (typeof SOCKET_EVENTS)[keyof typeof SOCKET_EVENTS];

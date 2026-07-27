// ============================================
// Socket.IO Event Type Map
// ============================================

import type { Task } from "./task";
import type { Column } from "./board";
import type { Notification } from "./notification";
import type { UserPublic } from "./user";

// --- Client → Server events ---
export interface ClientToServerEvents {
  "board:join": (boardId: string) => void;
  "board:leave": (boardId: string) => void;
  "task:move": (data: { taskId: string; columnId: string; position: number }) => void;
  "presence:heartbeat": (data: { boardId: string }) => void;
}

// --- Server → Client events ---
export interface ServerToClientEvents {
  "task:created": (task: Task) => void;
  "task:updated": (task: Partial<Task> & { id: string }) => void;
  "task:deleted": (data: { id: string; board_id: string }) => void;
  "task:moved": (data: { id: string; column_id: string; position: number }) => void;
  "column:created": (column: Column) => void;
  "column:updated": (column: Partial<Column> & { id: string }) => void;
  "column:deleted": (data: { id: string; board_id: string }) => void;
  "column:reordered": (data: { board_id: string; columns: Array<{ id: string; position: number }> }) => void;
  "member:joined": (data: { board_id: string; user: UserPublic }) => void;
  "member:left": (data: { board_id: string; user_id: string }) => void;
  "notification:new": (notification: Notification) => void;
  "presence:update": (data: { board_id: string; users: UserPublic[] }) => void;
}

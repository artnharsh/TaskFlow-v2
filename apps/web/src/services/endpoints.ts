// ============================================
// Typed API Endpoints
// ============================================

import api from "./api";
import type {
  ActivityDTO,
  AIGenerateResponseDTO,
  AISummaryDTO,
  AuthResponseDTO,
  AuthTokensDTO,
  BoardDetailDTO,
  BoardListItemDTO,
  ColumnDTO,
  CommentDTO,
  LabelDTO,
  MemberDTO,
  NotificationDTO,
  SearchResponseDTO,
  TaskDTO,
  UserDTO,
} from "../types/models";

export const authApi = {
  login: async (data: { email: string; password: string }): Promise<AuthResponseDTO> => {
    const res = await api.post<AuthResponseDTO>("/auth/login", data);
    return res.data;
  },
  register: async (data: {
    name: string;
    email: string;
    password: string;
  }): Promise<AuthResponseDTO> => {
    const res = await api.post<AuthResponseDTO>("/auth/register", data);
    return res.data;
  },
  refresh: async (refresh_token: string): Promise<AuthTokensDTO> => {
    const res = await api.post<AuthTokensDTO>("/auth/refresh", { refresh_token });
    return res.data;
  },
  me: async (): Promise<UserDTO> => {
    const res = await api.get<UserDTO>("/auth/me");
    return res.data;
  },
  logout: async (refresh_token: string): Promise<void> => {
    await api.post("/auth/logout", { refresh_token });
  },
};

export const usersApi = {
  updateMe: async (data: {
    name?: string;
    avatar_url?: string | null;
  }): Promise<UserDTO> => {
    const res = await api.patch<UserDTO>("/users/me", data);
    return res.data;
  },
  changePassword: async (data: {
    current_password: string;
    new_password: string;
  }): Promise<void> => {
    await api.post("/users/me/password", data);
  },
};

export const boardsApi = {
  list: async (): Promise<BoardListItemDTO[]> => {
    const res = await api.get<BoardListItemDTO[]>("/boards");
    return res.data;
  },
  create: async (data: {
    title: string;
    description?: string;
    color?: string;
  }): Promise<BoardDetailDTO> => {
    const res = await api.post<BoardDetailDTO>("/boards", data);
    return res.data;
  },
  get: async (boardId: string): Promise<BoardDetailDTO> => {
    const res = await api.get<BoardDetailDTO>(`/boards/${boardId}`);
    return res.data;
  },
  update: async (
    boardId: string,
    data: { title?: string; description?: string; color?: string },
  ): Promise<BoardListItemDTO> => {
    const res = await api.patch<BoardListItemDTO>(`/boards/${boardId}`, data);
    return res.data;
  },
  delete: async (boardId: string): Promise<void> => {
    await api.delete(`/boards/${boardId}`);
  },
  inviteMember: async (
    boardId: string,
    data: { email: string; role?: "admin" | "editor" | "viewer" },
  ): Promise<MemberDTO> => {
    const res = await api.post<MemberDTO>(`/boards/${boardId}/members`, data);
    return res.data;
  },
  updateMemberRole: async (
    boardId: string,
    userId: string,
    role: "admin" | "editor" | "viewer",
  ): Promise<MemberDTO> => {
    const res = await api.patch<MemberDTO>(`/boards/${boardId}/members/${userId}`, { role });
    return res.data;
  },
  removeMember: async (boardId: string, userId: string): Promise<void> => {
    await api.delete(`/boards/${boardId}/members/${userId}`);
  },
};

export const columnsApi = {
  create: async (boardId: string, data: { title: string }): Promise<ColumnDTO> => {
    const res = await api.post<ColumnDTO>(`/boards/${boardId}/columns`, data);
    return res.data;
  },
  update: async (columnId: string, data: { title: string }): Promise<ColumnDTO> => {
    const res = await api.patch<ColumnDTO>(`/columns/${columnId}`, data);
    return res.data;
  },
  delete: async (columnId: string): Promise<void> => {
    await api.delete(`/columns/${columnId}`);
  },
  reorder: async (boardId: string, column_ids: string[]): Promise<ColumnDTO[]> => {
    const res = await api.post<ColumnDTO[]>(`/boards/${boardId}/columns/reorder`, {
      column_ids,
    });
    return res.data;
  },
};

export const tasksApi = {
  create: async (
    boardId: string,
    data: {
      title: string;
      description?: string | null;
      priority?: string;
      column_id: string;
      assignee_id?: string | null;
      due_date?: string | null;
      label_ids?: string[];
      source?: string;
    },
  ): Promise<TaskDTO> => {
    const res = await api.post<TaskDTO>(`/boards/${boardId}/tasks`, data);
    return res.data;
  },
  update: async (
    taskId: string,
    data: {
      title?: string;
      description?: string | null;
      priority?: string;
      column_id?: string;
      assignee_id?: string | null;
      due_date?: string | null;
    },
  ): Promise<TaskDTO> => {
    const res = await api.patch<TaskDTO>(`/tasks/${taskId}`, data);
    return res.data;
  },
  move: async (
    taskId: string,
    data: { column_id: string; position: number },
  ): Promise<TaskDTO> => {
    const res = await api.post<TaskDTO>(`/tasks/${taskId}/move`, data);
    return res.data;
  },
  delete: async (taskId: string): Promise<void> => {
    await api.delete(`/tasks/${taskId}`);
  },
  listComments: async (taskId: string): Promise<CommentDTO[]> => {
    const res = await api.get<CommentDTO[]>(`/tasks/${taskId}/comments`);
    return res.data;
  },
  createComment: async (
    taskId: string,
    data: { body: string; parent_id?: string | null },
  ): Promise<CommentDTO> => {
    const res = await api.post<CommentDTO>(`/tasks/${taskId}/comments`, data);
    return res.data;
  },
  deleteComment: async (commentId: string): Promise<void> => {
    await api.delete(`/comments/${commentId}`);
  },
};

export const labelsApi = {
  list: async (boardId: string): Promise<LabelDTO[]> => {
    const res = await api.get<LabelDTO[]>(`/boards/${boardId}/labels`);
    return res.data;
  },
  create: async (
    boardId: string,
    data: { name: string; color: string },
  ): Promise<LabelDTO> => {
    const res = await api.post<LabelDTO>(`/boards/${boardId}/labels`, data);
    return res.data;
  },
  delete: async (labelId: string): Promise<void> => {
    await api.delete(`/labels/${labelId}`);
  },
  attach: async (taskId: string, labelId: string): Promise<void> => {
    await api.post(`/tasks/${taskId}/labels/${labelId}`);
  },
  detach: async (taskId: string, labelId: string): Promise<void> => {
    await api.delete(`/tasks/${taskId}/labels/${labelId}`);
  },
};

export const activityApi = {
  list: async (boardId: string, limit = 50): Promise<ActivityDTO[]> => {
    const res = await api.get<ActivityDTO[]>(`/boards/${boardId}/activity`, {
      params: { limit },
    });
    return res.data;
  },
};

export const notificationsApi = {
  list: async (unreadOnly = false, limit = 30): Promise<NotificationDTO[]> => {
    const res = await api.get<NotificationDTO[]>("/notifications", {
      params: { unread_only: unreadOnly, limit },
    });
    return res.data;
  },
  markRead: async (notificationId: string): Promise<void> => {
    await api.post(`/notifications/${notificationId}/read`);
  },
  markAllRead: async (): Promise<void> => {
    await api.post("/notifications/read-all");
  },
};

export const aiApi = {
  generate: async (
    boardId: string,
    data: { goal: string; count: number; column_id?: string | null },
  ): Promise<AIGenerateResponseDTO> => {
    const res = await api.post<AIGenerateResponseDTO>(`/boards/${boardId}/ai/generate`, data);
    return res.data;
  },
  summary: async (boardId: string): Promise<AISummaryDTO> => {
    const res = await api.get<AISummaryDTO>(`/boards/${boardId}/ai/summary`);
    return res.data;
  },
};

export const searchApi = {
  search: async (q: string, boardId?: string): Promise<SearchResponseDTO> => {
    const res = await api.get<SearchResponseDTO>("/search", {
      params: { q, ...(boardId ? { board_id: boardId } : {}) },
    });
    return res.data;
  },
};

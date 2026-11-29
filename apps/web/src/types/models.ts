// ============================================
// Frontend DTO Types — aligned with FastAPI /api/v1 responses
// ============================================

import type { TaskPriority, TaskSource } from "@taskflow/types";

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  is_email_verified?: boolean;
  created_at?: string;
}

export interface AuthTokensDTO {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface AuthResponseDTO {
  user: UserDTO;
  tokens: AuthTokensDTO;
}

export interface LabelDTO {
  id: string;
  name: string;
  color: string;
  board_id?: string;
  created_at?: string;
}

export interface TaskDTO {
  id: string;
  board_id: string;
  column_id: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  due_date: string | null;
  assignee_id: string | null;
  assignee_name: string | null;
  assignee_email: string | null;
  assignee_avatar: string | null;
  labels: LabelDTO[];
  position: number;
  source: TaskSource;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ColumnDTO {
  id: string;
  board_id: string;
  title: string;
  position: number;
}

export interface MemberDTO {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  role: string;
}

export interface BoardListItemDTO {
  id: string;
  title: string;
  description: string | null;
  color: string | null;
  owner_id: string;
  is_owner: boolean;
  task_count: number;
  member_count: number;
  created_at: string;
  updated_at: string;
}

export interface BoardDetailDTO {
  board: BoardListItemDTO;
  columns: ColumnDTO[];
  tasks: TaskDTO[];
  members: MemberDTO[];
  labels: LabelDTO[];
  role: string;
}

export interface CommentDTO {
  id: string;
  task_id: string;
  author_id: string;
  author_name: string | null;
  parent_id: string | null;
  body: string;
  created_at: string;
  updated_at: string;
}

export interface ActivityDTO {
  id: string;
  board_id: string;
  user_id: string;
  user_name: string | null;
  user_avatar: string | null;
  action: string;
  message: string | null;
  metadata?: Record<string, unknown> | null;
  created_at: string;
}

export interface NotificationDTO {
  id: string;
  type: string;
  title: string;
  message: string | null;
  metadata?: Record<string, unknown> | null;
  is_read: boolean;
  created_at: string;
}

export interface AITaskSuggestionDTO {
  title: string;
  description: string;
  priority: TaskPriority;
}

export interface AIGenerateResponseDTO {
  tasks: AITaskSuggestionDTO[];
}

export interface AISummaryDTO {
  headline: string;
  completed: string[];
  in_progress: string[];
  risks: string[];
  recommendations: string[];
}

export interface SearchResponseDTO {
  query: string;
  boards: Array<{
    id: string;
    title: string;
    description: string | null;
    color: string | null;
  }>;
  tasks: Array<{
    id: string;
    board_id: string;
    board_title: string;
    column_id: string;
    title: string;
    description: string | null;
    priority: TaskPriority;
    due_date: string | null;
  }>;
  comments: Array<{
    id: string;
    task_id: string;
    board_id: string;
    task_title: string;
    body: string;
    author_name: string | null;
    created_at: string;
  }>;
}

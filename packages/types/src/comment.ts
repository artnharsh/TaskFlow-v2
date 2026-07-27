// ============================================
// Comment, Mention & Reaction Types
// ============================================

import type { UserPublic } from "./user";

export interface Comment {
  id: string;
  task_id: string;
  author_id: string;
  parent_id: string | null;
  body: string;
  created_at: string;
  updated_at: string;
}

export interface CommentWithAuthor extends Comment {
  author: UserPublic;
  replies?: CommentWithAuthor[];
  mentions: Mention[];
  reactions: Reaction[];
}

export interface Mention {
  id: string;
  comment_id: string;
  user_id: string;
  created_at: string;
}

export type ReactionEntityType = "comment" | "task";

export interface Reaction {
  id: string;
  entity_type: ReactionEntityType;
  entity_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
}

// ============================================
// AI & RAG Types
// ============================================

export type AIInsightType = "risk_flag" | "summary" | "recommendation";
export type AIInsightStatus = "active" | "dismissed" | "resolved";
export type KnowledgeDocStatus = "processing" | "ready" | "failed";

export interface AIInsight {
  id: string;
  board_id: string;
  insight_type: AIInsightType;
  title: string;
  description: string | null;
  metadata: Record<string, unknown> | null;
  status: AIInsightStatus;
  created_at: string;
  expires_at: string | null;
}

export interface Embedding {
  id: string;
  entity_type: "task" | "comment" | "knowledge_chunk";
  entity_id: string;
  model: string;
  content_hash: string;
  created_at: string;
  // Note: embedding vector not exposed to frontend
}

export interface KnowledgeDocument {
  id: string;
  board_id: string;
  uploaded_by: string;
  title: string;
  file_url: string;
  mime_type: string;
  file_size: number;
  status: KnowledgeDocStatus;
  chunk_count: number;
  created_at: string;
}

export interface KnowledgeChunk {
  id: string;
  document_id: string;
  chunk_index: number;
  content: string;
  token_count: number;
  created_at: string;
}

// --- AI Request / Response types for the frontend ---

export interface AIGenerateRequest {
  board_id: string;
  prompt: string;
  context?: string;
  max_tasks?: number;
}

export interface AIGeneratedTask {
  title: string;
  description: string | null;
  priority: import("./task").TaskPriority;
  subtasks?: string[];
}

export interface AIGenerateResponse {
  tasks: AIGeneratedTask[];
  reasoning: string;
}

export interface AISummaryRequest {
  board_id: string;
  time_range?: "day" | "week" | "sprint";
}

export interface AISummaryResponse {
  summary: string;
  highlights: string[];
  risks: string[];
}

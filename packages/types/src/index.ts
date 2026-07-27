// @taskflow/types — barrel export

// Auth & Users
export type {
  User,
  UserPublic,
  UserPreferences,
  RefreshToken,
  OAuthProvider,
  OAuthAccount,
  EmailVerification,
} from "./user";

// RBAC
export type { RoleName, Role, Permission, RolePermission } from "./rbac";

// Boards
export type {
  Board,
  BoardWithMeta,
  BoardMember,
  BoardMemberWithUser,
  Column,
  ColumnWithTasks,
} from "./board";

// Tasks
export type {
  TaskPriority,
  TaskSource,
  DependencyType,
  MilestoneStatus,
  ApprovalStatus,
  Task,
  TaskWithRelations,
  Subtask,
  TaskDependency,
  TaskRecurrence,
  Milestone,
  TaskVersion,
  Approval,
  CustomFieldDefinition,
  CustomFieldValue,
} from "./task";

// Labels
export type { Label, TaskLabel } from "./label";

// Comments
export type {
  Comment,
  CommentWithAuthor,
  Mention,
  ReactionEntityType,
  Reaction,
} from "./comment";

// Attachments
export type { Attachment } from "./attachment";

// Notifications
export type {
  NotificationType,
  NotificationMetadata,
  Notification,
} from "./notification";

// Analytics
export type {
  TaskTransition,
  Activity,
  BoardAnalytics,
} from "./analytics";

// AI
export type {
  AIInsightType,
  AIInsightStatus,
  KnowledgeDocStatus,
  AIInsight,
  Embedding,
  KnowledgeDocument,
  KnowledgeChunk,
  AIGenerateRequest,
  AIGeneratedTask,
  AIGenerateResponse,
  AISummaryRequest,
  AISummaryResponse,
} from "./ai";

// Audit
export type { AuditTargetType, AuditLog } from "./audit";

// API
export type {
  ApiResponse,
  PaginatedResponse,
  ApiError,
  AuthTokens,
  LoginRequest,
  RegisterRequest,
} from "./api";

// Socket Events
export type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "./socket-events";

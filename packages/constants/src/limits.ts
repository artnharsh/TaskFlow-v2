// ============================================
// Application Limits
// ============================================

export const LIMITS = {
  /** Max file upload size in bytes (10 MB) */
  MAX_FILE_SIZE: 10 * 1024 * 1024,

  /** Max members per board */
  MAX_BOARD_MEMBERS: 50,

  /** Max labels per board */
  MAX_LABELS_PER_BOARD: 30,

  /** Max labels per task */
  MAX_LABELS_PER_TASK: 8,

  /** Max subtasks per task */
  MAX_SUBTASKS_PER_TASK: 50,

  /** Max columns per board */
  MAX_COLUMNS_PER_BOARD: 20,

  /** Max attachments per task */
  MAX_ATTACHMENTS_PER_TASK: 20,

  /** Max knowledge documents per board */
  MAX_KNOWLEDGE_DOCS_PER_BOARD: 50,

  /** Pagination defaults */
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,

  /** Password constraints */
  MIN_PASSWORD_LENGTH: 8,
  MAX_PASSWORD_LENGTH: 128,

  /** Name constraints */
  MAX_NAME_LENGTH: 100,
  MAX_TITLE_LENGTH: 200,
  MAX_DESCRIPTION_LENGTH: 5000,
  MAX_COMMENT_LENGTH: 10000,
} as const;

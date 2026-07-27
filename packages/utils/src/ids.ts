// ============================================
// ID Utilities
// ============================================

/**
 * Generate a crypto-quality UUID v4.
 * Falls back to Math.random if crypto is unavailable.
 */
export const generateId = (): string => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback (older environments)
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
};

/**
 * Short 8-char ID — for display/debugging, NOT for database keys.
 */
export const shortId = (): string =>
  Math.random().toString(36).substring(2, 10);

/**
 * Truncate a string with ellipsis.
 */
export const truncate = (str: string, maxLength: number): string =>
  str.length <= maxLength ? str : `${str.slice(0, maxLength - 1)}…`;

/**
 * Pluralize a word based on count.
 * pluralize(1, "task") → "1 task"
 * pluralize(5, "task") → "5 tasks"
 */
export const pluralize = (count: number, singular: string, plural?: string): string =>
  `${count} ${count === 1 ? singular : (plural ?? `${singular}s`)}`;

// ============================================
// Date Formatting Utilities
// ============================================

import { formatDistanceToNow, format, isPast, isToday, isTomorrow } from "date-fns";

/**
 * "2 hours ago", "3 days ago", etc.
 */
export const relativeTime = (date: string | Date | null | undefined): string => {
  if (!date) return "";
  try {
    return formatDistanceToNow(new Date(date), { addSuffix: true });
  } catch {
    return "";
  }
};

export interface DueDateInfo {
  label: string;
  overdue: boolean;
}

/**
 * Format a due date for display on task cards.
 * Returns "Today", "Tomorrow", or "Jul 15" with overdue flag.
 */
export const formatDueDate = (date: string | Date | null | undefined): DueDateInfo | null => {
  if (!date) return null;
  const d = new Date(date);
  if (isToday(d)) return { label: "Today", overdue: false };
  if (isTomorrow(d)) return { label: "Tomorrow", overdue: false };
  return { label: format(d, "MMM d"), overdue: isPast(d) };
};

/**
 * Format a full date string — "Jul 15, 2026"
 */
export const formatFullDate = (date: string | Date): string =>
  format(new Date(date), "MMM d, yyyy");

/**
 * Format a date with time — "Jul 15, 2026 at 3:45 PM"
 */
export const formatDateTime = (date: string | Date): string =>
  format(new Date(date), "MMM d, yyyy 'at' h:mm a");

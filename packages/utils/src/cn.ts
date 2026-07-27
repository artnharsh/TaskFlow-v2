// ============================================
// Class Name Joiner
// ============================================

/**
 * Tiny classnames joiner — no external deps.
 * Same approach as v1, now with TypeScript.
 *
 * Usage: cn("base", isActive && "active", undefined, "extra")
 */
type ClassValue = string | number | boolean | undefined | null;

export const cn = (...args: (ClassValue | ClassValue[])[]): string =>
  args.flat().filter(Boolean).join(" ");

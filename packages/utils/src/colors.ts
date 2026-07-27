// ============================================
// Color & String Utilities
// ============================================

/**
 * Get initials from a name — "John Doe" → "JD"
 */
export const initials = (name: string = ""): string =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "?";

/** Earthy palette matching the green theme */
const AVATAR_PALETTE = [
  "#2f8159", "#2c9c8f", "#6f9b54", "#5f7da6",
  "#c26a45", "#9a7b3c", "#a05d7d",
] as const;

/**
 * Deterministic avatar background color from a string id.
 */
export const colorFromId = (id: string = ""): string => {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length]!;
};

/**
 * Convert a hex color to rgba with alpha.
 * "ff6b6b" → "rgba(255, 107, 107, 0.1)"
 */
export const hexToRgba = (hex: string, alpha: number = 1): string => {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

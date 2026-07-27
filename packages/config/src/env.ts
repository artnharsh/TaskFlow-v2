// ============================================
// Environment Configuration Utilities
// ============================================

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Get an environment variable with an optional fallback.
 * Works with both Vite (import.meta.env) and Node (process.env).
 */
export const getEnvVar = (key: string, fallback?: string): string | undefined => {
  // Vite environment
  try {
    const meta = (import.meta as any);
    if (meta?.env?.[key] !== undefined) {
      return meta.env[key] as string;
    }
  } catch {
    // Not in a Vite environment
  }

  // Node environment
  try {
    if (typeof globalThis !== "undefined" && (globalThis as any).process?.env?.[key] !== undefined) {
      return (globalThis as any).process.env[key] as string;
    }
  } catch {
    // Not in a Node environment
  }

  return fallback;
};

/**
 * Require an environment variable — throws if not set.
 */
export const requireEnvVar = (key: string): string => {
  const value = getEnvVar(key);
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

/**
 * Check if running in production.
 */
export const isProduction = (): boolean =>
  getEnvVar("NODE_ENV") === "production" ||
  getEnvVar("VITE_MODE") === "production";

/**
 * Check if running in development.
 */
export const isDevelopment = (): boolean =>
  getEnvVar("NODE_ENV") === "development" ||
  getEnvVar("VITE_MODE") === "development" ||
  !isProduction();

// ============================================
// Common Validation Schemas
// ============================================

import { z } from "zod";

/** UUID string validator */
export const uuidSchema = z.string().uuid("Invalid UUID");

/** Pagination query params */
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  page_size: z.coerce.number().int().min(1).max(100).default(20),
});

/** Search query */
export const searchSchema = z.object({
  q: z.string().min(1, "Search query is required").max(200),
  page: z.coerce.number().int().min(1).default(1),
  page_size: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationInput = z.infer<typeof paginationSchema>;
export type SearchInput = z.infer<typeof searchSchema>;

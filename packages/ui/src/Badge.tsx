import { type ReactNode } from "react";
import { cn } from "@taskflow/utils";

// ============================================
// Badge Components
// ============================================

export interface BadgeProps {
  children: ReactNode;
  className?: string;
}

export const Badge = ({ children, className }: BadgeProps) => (
  <span
    className={cn(
      "inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium tracking-tight text-muted",
      className,
    )}
  >
    {children}
  </span>
);

export interface PriorityBadgeProps {
  priority: string;
  label: string;
  color: string;
  className?: string;
}

export const PriorityBadge = ({ label, color, className }: PriorityBadgeProps) => (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-tight",
      className,
    )}
    style={{ color, backgroundColor: `${color}18` }}
  >
    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
    {label}
  </span>
);

export const PriorityTag = ({ label, color, className }: PriorityBadgeProps) => (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em]",
      className,
    )}
    style={{ color, backgroundColor: `${color}14` }}
  >
    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
    {label}
  </span>
);

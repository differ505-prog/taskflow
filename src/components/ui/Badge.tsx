import * as React from "react";
import { cn } from "@/lib/cn";

/**
 * Badge — 輕量狀態標記
 *
 * tone 對應設計系統語意色：
 * - brand   → var(--brand) / var(--brand-tint)
 * - success → var(--status-success)
 * - warning → var(--status-warning)
 * - neutral → var(--text-tertiary) / var(--surface-hover)
 */
export type BadgeTone = "brand" | "success" | "warning" | "neutral";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  /** 右側附帶內容（例如數量） */
  children?: React.ReactNode;
}

const TONE_STYLE: Record<BadgeTone, { color: string; background: string }> = {
  brand: { color: "var(--brand)", background: "var(--brand-tint)" },
  success: { color: "var(--status-success)", background: "var(--status-success-tint)" },
  warning: { color: "var(--status-warning)", background: "var(--status-warning-tint)" },
  neutral: { color: "var(--text-secondary)", background: "var(--surface-hover)" },
};

export function Badge({ tone = "neutral", className, style, ...props }: BadgeProps) {
  const t = TONE_STYLE[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium leading-5",
        className
      )}
      style={{ color: t.color, background: t.background, ...style }}
      {...props}
    />
  );
}

export default Badge;

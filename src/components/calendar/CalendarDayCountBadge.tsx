"use client";

import type { Task } from "@/lib/types";
import { isFlexibleOnDate } from "@/lib/smartReschedule";

export interface CalendarDayCountBadgeProps {
  dateStr: string;
  pendingTasks: Task[];
  hideRecurring: boolean;
  isSearchMatch: boolean;
}

/**
 * CalendarDayCountBadge — 月視圖單格任務指示
 *
 * 方案 1 視覺權重分級 + 一鍵只看硬排程：
 * - 有硬排程（單日任務 / 跨日截止日）：實心主色圓（另有彈性任務時旁加極小淡灰圓點）
 * - 僅彈性任務（重複 / 跨日中間日）且未隱藏：退居淡灰虛線空心圓
 * - 「只看硬排程」開啟時：僅彈性日直接留白
 */
export function CalendarDayCountBadge({
  dateStr,
  pendingTasks,
  hideRecurring,
  isSearchMatch,
}: CalendarDayCountBadgeProps) {
  const hardCount = pendingTasks.filter((t) => !isFlexibleOnDate(t, dateStr)).length;
  const flexibleCount = pendingTasks.length - hardCount;

  if (hardCount > 0) {
    const hasExtraFlexible = !hideRecurring && flexibleCount > 0;
    const label = hasExtraFlexible
      ? `${hardCount} 項單日／截止任務，另有 ${flexibleCount} 項重複或跨日進行中`
      : `${hardCount} 項單日／截止未完成任務`;
    return (
      <span className="inline-flex items-center gap-0.5" title={label} aria-label={label}>
        <span
          className="min-w-[17px] h-[17px] flex items-center justify-center rounded-full text-[11px] font-semibold px-1"
          style={{ background: "var(--brand)", color: "var(--brand-foreground)" }}
        >
          {hardCount}
        </span>
        {hasExtraFlexible && (
          <span
            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
            style={{ background: "var(--text-tertiary)", opacity: 0.65 }}
            aria-hidden="true"
          />
        )}
      </span>
    );
  }

  if (!hideRecurring && flexibleCount > 0) {
    const label = `僅 ${flexibleCount} 項重複或跨日進行中任務（可彈性安排）`;
    return (
      <span
        className="min-w-[17px] h-[17px] flex items-center justify-center rounded-full text-[11px] font-medium px-1"
        style={{
          border: "1px dashed var(--text-tertiary)",
          color: "var(--text-tertiary)",
          background: "transparent",
        }}
        title={label}
        aria-label={label}
      >
        {flexibleCount}
      </span>
    );
  }

  if (isSearchMatch) {
    return (
      <span className="text-[11px] font-medium" style={{ color: "var(--brand)" }}>
        ✓
      </span>
    );
  }

  return null;
}

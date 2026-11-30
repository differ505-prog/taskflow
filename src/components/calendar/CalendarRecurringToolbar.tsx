"use client";

import { Repeat } from "lucide-react";

export interface CalendarRecurringToolbarProps {
  hideRecurring: boolean;
  onToggleHideRecurring: () => void;
}

/**
 * CalendarRecurringToolbar — 月視圖輔助列：左側圖例 + 右側一鍵「只看硬排程」切換
 */
export function CalendarRecurringToolbar({
  hideRecurring,
  onToggleHideRecurring,
}: CalendarRecurringToolbarProps) {
  return (
    <div className="flex items-center justify-between gap-2 mb-2.5 flex-shrink-0">
      <div
        className="flex items-center gap-3 min-w-0 text-[11px]"
        style={{ color: "var(--text-tertiary)" }}
      >
        {hideRecurring ? (
          <span className="truncate font-medium" style={{ color: "var(--brand)" }}>
            僅顯示單日與截止日
          </span>
        ) : (
          <>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ background: "var(--brand)" }}
                aria-hidden="true"
              />
              單日/截止
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ border: "1px dashed var(--text-tertiary)" }}
                aria-hidden="true"
              />
              重複/方案
            </span>
          </>
        )}
      </div>

      <button
        type="button"
        onClick={onToggleHideRecurring}
        aria-pressed={hideRecurring}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors flex-shrink-0 press-effect"
        style={
          hideRecurring
            ? {
                background: "var(--brand)",
                color: "var(--brand-foreground)",
                border: "1px solid var(--brand)",
              }
            : {
                background: "var(--surface-muted)",
                color: "var(--text-secondary)",
                border: "1px solid var(--border)",
              }
        }
        title={
          hideRecurring
            ? "目前僅顯示單日與截止日，點擊恢復顯示全部"
            : "隱藏重複與跨日中間日，快速找出空檔日"
        }
      >
        <Repeat className="w-3 h-3" aria-hidden="true" />
        <span>只看硬排程</span>
      </button>
    </div>
  );
}

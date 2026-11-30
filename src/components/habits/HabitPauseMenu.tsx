"use client";

import type { Habit } from "@/lib/types";

export interface HabitPauseMenuProps {
  habit: Habit;
  tomorrowStr: string;
  customResumeDate: string;
  onCustomResumeDateChange: (value: string) => void;
  onPauseWeeks: (weeks: number) => void;
  onPauseUntilMonthEnd: () => void;
  onConfirmCustom: () => void;
  onCancel: () => void;
}

/**
 * HabitPauseMenu — 「休眠至…」選單（1 週後 / 月底 / 自訂日期）
 */
export function HabitPauseMenu({
  tomorrowStr,
  customResumeDate,
  onCustomResumeDateChange,
  onPauseWeeks,
  onPauseUntilMonthEnd,
  onConfirmCustom,
  onCancel,
}: HabitPauseMenuProps) {
  return (
    <div
      className="mt-2 flex flex-wrap items-center gap-2 rounded-xl px-3 py-2.5"
      style={{ background: "var(--surface-muted)" }}
    >
      <span className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
        休眠至
      </span>
      <button
        type="button"
        onClick={() => onPauseWeeks(1)}
        className="min-h-[44px] rounded-xl px-3 py-1.5 text-[12px] font-medium transition-opacity hover:opacity-80"
        style={{ background: "var(--surface-hover)", color: "var(--text-primary)" }}
      >
        1 週後
      </button>
      <button
        type="button"
        onClick={onPauseUntilMonthEnd}
        className="min-h-[44px] rounded-xl px-3 py-1.5 text-[12px] font-medium transition-opacity hover:opacity-80"
        style={{ background: "var(--surface-hover)", color: "var(--text-primary)" }}
      >
        月底
      </button>
      <input
        type="date"
        value={customResumeDate}
        min={tomorrowStr}
        onChange={(e) => onCustomResumeDateChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            onCancel();
          }
        }}
        className="input w-auto min-h-[44px] cursor-pointer"
        aria-label="自訂喚醒日"
      />
      <button
        type="button"
        onClick={onConfirmCustom}
        disabled={!customResumeDate || customResumeDate < tomorrowStr}
        className="min-h-[44px] rounded-xl px-3 py-1.5 text-[12px] font-medium transition-opacity disabled:opacity-40 hover:opacity-80"
        style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
      >
        確認休眠
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="min-h-[44px] rounded-xl px-3 py-1.5 text-[12px] font-medium transition-opacity hover:opacity-80"
        style={{ color: "var(--text-secondary)" }}
      >
        取消
      </button>
    </div>
  );
}

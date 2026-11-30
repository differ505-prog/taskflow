"use client";

import { CalendarDays, Clock, Compass, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";

export interface HabitsHeaderProps {
  today: string;
  selectedDate: string;
  totalTodayMinutes: number;
  totalTodayPomodoros: number;
  selectedDateDone: number;
  activeHabitCount: number;
  archivedCount: number;
  showArchived: boolean;
  showCalendar: boolean;
  latestTodayRecord: { timeStr: string; rel: string } | null;
  onSelectToday: () => void;
  onToggleArchived: () => void;
  onToggleCalendar: () => void;
  onOpenCompoundPicker: () => void;
  onOpenForm: () => void;
}

/**
 * HabitsHeader — 習慣頁頁首（投資量宣告 + 工具列）
 */
export function HabitsHeader({
  today,
  selectedDate,
  totalTodayMinutes,
  totalTodayPomodoros,
  selectedDateDone,
  activeHabitCount,
  archivedCount,
  showArchived,
  showCalendar,
  latestTodayRecord,
  onSelectToday,
  onToggleArchived,
  onToggleCalendar,
  onOpenCompoundPicker,
  onOpenForm,
}: HabitsHeaderProps) {
  const selectedDateLabel =
    selectedDate === today
      ? "今日"
      : selectedDate.replace(/^\d{4}-/, "").replace("-", "/");

  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-[18px] font-semibold" style={{ color: "var(--text-primary)" }}>
          習慣打卡
        </h1>
        {/* ── 投資量宣告 ─────────────────────────────────────── */}
        {totalTodayMinutes > 0 ? (
          /* 有投資時：大字說時間，清晰標記總分鐘數（無須心算），次要行說番茄 + 完成數 */
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <p
                className="text-[20px] font-semibold leading-tight tabular-nums"
                style={{ color: "var(--text-primary)" }}
              >
                {formatMinutes(totalTodayMinutes).primary}
              </p>
              {totalTodayMinutes >= 60 && (
                <span
                  className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium tabular-nums"
                  style={{
                    background: "var(--brand-tint)",
                    color: "var(--brand)",
                    border: "1px solid color-mix(in srgb, var(--brand) 20%, transparent)",
                  }}
                  title={`今日累計投入 ${totalTodayMinutes} 分鐘`}
                >
                  共 {totalTodayMinutes} 分鐘
                </span>
              )}
              {selectedDate !== today && (
                <button
                  type="button"
                  onClick={onSelectToday}
                  className="px-2 py-0.5 rounded-full text-[11px] font-medium transition-colors hover:opacity-80"
                  style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
                  title="切換回今日"
                >
                  回到今天 →
                </button>
              )}
            </div>
            <p
              className="text-[12px] flex items-center gap-1.5 flex-wrap"
              style={{ color: "var(--text-tertiary)", opacity: 0.7 }}
            >
              <span>
                🍅 {totalTodayPomodoros} 個番茄 · 共 {totalTodayMinutes} 分鐘
              </span>
              {latestTodayRecord && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5">
                    <Clock className="w-3 h-3 opacity-70" />
                    上次記錄 {latestTodayRecord.timeStr} ({latestTodayRecord.rel})
                  </span>
                </>
              )}
              <span>·</span>
              <span>
                {selectedDate === today ? "今日已推進" : `${selectedDateLabel} 紀錄`}
              </span>
              <span>·</span>
              <span>
                完成 {selectedDateDone}/{activeHabitCount} 個習慣
              </span>
            </p>
          </div>
        ) : (
          /* 無投資時：柔性備忘，不說 0 */
          <div className="space-y-0.5 mt-1">
            <div className="flex items-center gap-2">
              <p className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
                {selectedDateLabel} 完成 {selectedDateDone}/{activeHabitCount} 個習慣
              </p>
              {selectedDate !== today && (
                <button
                  type="button"
                  onClick={onSelectToday}
                  className="px-2 py-0.5 rounded-full text-[11px] font-medium transition-colors hover:opacity-80"
                  style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
                  title="切換回今日"
                >
                  回到今天 →
                </button>
              )}
            </div>
            <p className="text-[12px]" style={{ color: "var(--text-tertiary)", opacity: 0.5 }}>
              隨時可以按 🍅 5 分鐘起步
            </p>
          </div>
        )}
        {archivedCount > 0 && !showArchived && (
          <p className="text-[12px] mt-0.5" style={{ color: "var(--text-tertiary)", opacity: 0.5 }}>
            已封存 {archivedCount} 個
          </p>
        )}
      </div>
      {/* 工具列：手機 375px 以 flex-wrap 換行 + 圖示化標籤避免橫向溢位 */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {archivedCount > 0 && (
          <button
            onClick={onToggleArchived}
            className="px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors hover:bg-[var(--hover-bg)] whitespace-nowrap"
            style={{ color: "var(--text-secondary)" }}
          >
            {showArchived ? "← 返回" : `查看封存 (${archivedCount})`}
          </button>
        )}
        <Button
          onClick={onToggleCalendar}
          aria-label="月曆視圖"
          className="flex items-center gap-1.5 whitespace-nowrap"
          icon={<CalendarDays className="w-4 h-4" />}
        >
          <span className="hidden sm:inline">{showCalendar ? "列表" : "月曆"}</span>
        </Button>
        <Button
          onClick={onOpenCompoundPicker}
          aria-label="挑選複利實驗"
          className="flex items-center gap-1.5 whitespace-nowrap"
          variant="ghost"
          icon={<Compass className="w-4 h-4" />}
        >
          <span className="hidden sm:inline">複利實驗</span>
        </Button>
        <Button
          onClick={onOpenForm}
          aria-label="新增習慣"
          className="flex items-center gap-1.5 whitespace-nowrap"
          icon={<Plus className="w-4 h-4" />}
        >
          新增習慣
        </Button>
      </div>
    </div>
  );
}

/**
 * 把分鐘數轉換成「X 小時 Y 分鐘」或「Y 分鐘」
 * 目標：視覺重量鎖定在 2 個 token 以內
 */
export function formatMinutes(mins: number): { primary: string; secondary: string } {
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return {
      primary: `${h} 小時${m > 0 ? ` ${m} 分鐘` : ""}`,
      secondary: `${mins} 分鐘`,
    };
  }
  return { primary: `${mins} 分鐘`, secondary: `${mins} 分鐘` };
}

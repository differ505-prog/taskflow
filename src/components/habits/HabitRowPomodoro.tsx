"use client";

import { PomodoroSplitPill } from "@/components/PomodoroSplitPill";

export type HabitPomodoroState = "idle" | "running" | "paused" | "busy-other";

export interface HabitRowPomodoroProps {
  habitTitle: string;
  color: string;
  /** 番茄單位時長（手動「+」每按一顆代表的分鐘數） */
  unitMinutes: number;
  /** 本日已記錄的番茄數 */
  todayPoms: number;
  isArchived: boolean;
  /** 番茄進行中（含暫停）時鎖定手動增減 */
  isManualCounterLocked: boolean;
  pomodoroState: HabitPomodoroState;
  pomodoroSecondsLeft?: number;
  onStartPomodoro: (minutes: number) => void;
  onSelectPomodoroDuration?: (minutes: number) => void;
  onPausePomodoro: () => void;
  onResumePomodoro: () => void;
  onStopPomodoro: () => void;
  onIncrementPomodoro: () => void;
  onDecrementPomodoro: () => void;
}

/**
 * HabitRowPomodoro — 番茄膠囊 + 手動番茄計數器
 */
export function HabitRowPomodoro({
  habitTitle,
  color,
  unitMinutes,
  todayPoms,
  isArchived,
  isManualCounterLocked,
  pomodoroState,
  pomodoroSecondsLeft,
  onStartPomodoro,
  onSelectPomodoroDuration,
  onPausePomodoro,
  onResumePomodoro,
  onStopPomodoro,
  onIncrementPomodoro,
  onDecrementPomodoro,
}: HabitRowPomodoroProps) {
  return (
    <div className="flex items-center gap-2 mt-2 flex-wrap">
      {/* 分裂式番茄膠囊：左半部開始、右半部選時長（統一與任務列表共用元件） */}
      <PomodoroSplitPill
        minutes={unitMinutes}
        state={pomodoroState}
        secondsLeft={pomodoroSecondsLeft}
        revealOnGroupHover={false}
        disabled={isArchived}
        onStart={(mins) => onStartPomodoro(mins)}
        onSelectDuration={(mins) => onSelectPomodoroDuration?.(mins)}
        onPause={onPausePomodoro}
        onResume={onResumePomodoro}
        onStop={onStopPomodoro}
        itemLabel={habitTitle}
      />

      {/* ── 手動登錄計數器 ──────────────────────────── */}
      <div className="flex items-center gap-1 ml-auto" role="group" aria-label="手動調整番茄計數">
        {/* 減一按鈕：≥1 時才顯示 */}
        {todayPoms > 0 && (
          <button
            type="button"
            onClick={onDecrementPomodoro}
            disabled={isManualCounterLocked}
            className="w-6 h-6 flex items-center justify-center rounded-md text-[13px] font-medium transition-all duration-150 disabled:cursor-not-allowed hover:bg-[var(--hover-bg)]"
            style={{
              color: "var(--text-tertiary)",
              opacity: isManualCounterLocked ? 0.4 : 1,
            }}
            aria-label={`移除 1 個番茄（目前 ${todayPoms} 個，每顆 ${unitMinutes} 分）`}
            title={`移除 1 個番茄（−${unitMinutes} 分）`}
          >
            −
          </button>
        )}

        {/* 本日番茄計數（置於 − / + 之間，湊成 [−] [×N] [+] 三件式） */}
        {todayPoms > 0 && (
          <span
            className="text-[11px] font-medium px-2 py-0.5 rounded-full tabular-nums"
            style={{ background: color + "22", color }}
            aria-label={`本日 ${todayPoms} 個番茄`}
          >
            ×{todayPoms}
          </span>
        )}

        {/* 加一按鈕 */}
        <button
          type="button"
          onClick={onIncrementPomodoro}
          disabled={isManualCounterLocked}
          className="w-6 h-6 flex items-center justify-center rounded-md text-[14px] font-medium transition-all duration-150 disabled:cursor-not-allowed"
          style={{
            color: "var(--brand)",
            background: "var(--brand-tint)",
            opacity: isManualCounterLocked ? 0.4 : 1,
          }}
          aria-label={`記錄 1 個番茄（目前 ${todayPoms} 個，每顆 ${unitMinutes} 分）`}
          title={`手動記錄 1 個番茄（+${unitMinutes} 分）`}
        >
          +
        </button>

        {/* 番茄單位時長 — 讓「+ 會加多少分鐘」隨時可見、可預期 */}
        <span
          className="ml-0.5 text-[11px] tabular-nums whitespace-nowrap"
          style={{ color: "var(--text-tertiary)", opacity: 0.6 }}
          title={`每顆番茄代表 ${unitMinutes} 分鐘（點上方 🍅 晶片可調整單位）`}
        >
          每顆 {unitMinutes} 分
        </span>
      </div>
    </div>
  );
}

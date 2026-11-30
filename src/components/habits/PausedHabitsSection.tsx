"use client";

import type { Habit } from "@/lib/types";

export interface PausedHabitsSectionProps {
  pausedHabits: Habit[];
  today: string;
  showPausedSection: boolean;
  /** 該習慣所屬方案是否休眠中（用於區分顯示文案） */
  isPlanPaused: (habit: Habit) => boolean;
  /** 該習慣目前生效中的休眠截止日 */
  getPauseUntil: (habit: Habit) => string | null;
  onToggleSection: () => void;
  onEarlyResume: (habit: Habit) => void;
}

/**
 * PausedHabitsSection — 「休眠中」溫柔折疊區
 */
export function PausedHabitsSection({
  pausedHabits,
  showPausedSection,
  isPlanPaused,
  getPauseUntil,
  onToggleSection,
  onEarlyResume,
}: PausedHabitsSectionProps) {
  if (pausedHabits.length === 0) return null;

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={onToggleSection}
        className="min-h-[44px] w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-opacity hover:opacity-80"
        style={{ background: "var(--surface-muted)" }}
        aria-expanded={showPausedSection}
      >
        <span className="text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>
          休眠中（{pausedHabits.length}）
        </span>
        <span className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
          {showPausedSection ? "收起" : "展開"}
        </span>
      </button>

      {showPausedSection && (
        <div className="mt-2 space-y-2">
          {pausedHabits.map((habit) => {
            const pauseUntil = getPauseUntil(habit);
            const planPaused = isPlanPaused(habit);
            return (
              <div
                key={habit.id}
                className="rounded-xl px-3 py-2.5 flex flex-wrap items-center justify-between gap-2"
                style={{ background: "var(--surface-muted)" }}
              >
                <div className="min-w-0">
                  <p
                    className="text-[13px] font-medium truncate"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {habit.title}
                  </p>
                  <p className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                    {planPaused
                      ? "所屬方案休眠中"
                      : pauseUntil
                        ? `休眠至 ${pauseUntil} · 自動喚醒`
                        : "休眠中"}
                  </p>
                </div>
                {!planPaused && (
                  <button
                    type="button"
                    onClick={() => onEarlyResume(habit)}
                    className="min-h-[44px] rounded-xl px-3 py-1.5 text-[12px] font-medium transition-opacity hover:opacity-80"
                    style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
                  >
                    提前喚醒
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

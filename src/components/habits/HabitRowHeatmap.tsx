"use client";

import { AnimatePresence, motion } from "framer-motion";
import { getCheckinMinutes, type HabitBalance } from "@/lib/habitBalance";
import type { Habit } from "@/lib/types";

/** 取得最近 30 天（含今天）日期字串 */
export function getLast30Days(): string[] {
  const days: string[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    days.push(`${y}-${m}-${day}`);
  }
  return days;
}

export interface HabitRowHeatmapProps {
  show: boolean;
  habit: Habit;
  balanceInfo: HabitBalance | null;
  completedDays: Set<string>;
  heatmapColors: (date: string) => string;
}

/**
 * HabitRowHeatmap — 30 天熱力圖
 */
export function HabitRowHeatmap({
  show,
  habit,
  balanceInfo,
  completedDays,
  heatmapColors,
}: HabitRowHeatmapProps) {
  const last30Days = getLast30Days();

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="overflow-hidden"
        >
          <div className="grid grid-cols-10 gap-1 mt-3">
            {last30Days.map((date) => {
              const d = new Date(date);
              const dayOfWeek = d.getDay();
              return (
                <div
                  key={date}
                  className="aspect-square rounded-sm transition-colors"
                  style={{
                    background: heatmapColors(date),
                    opacity: dayOfWeek === 0 || dayOfWeek === 6 ? 0.5 : 1,
                  }}
                  title={
                    balanceInfo
                      ? `${date} · 投入 ${getCheckinMinutes(habit.checkins.find((c) => c.date === date), habit.pomodoroMinutes ?? 25)} 分 / 目標 ${balanceInfo.minutes} 分`
                      : `${date}${completedDays.has(date) ? " ✓" : ""}`
                  }
                />
              );
            })}
          </div>
          <div className="flex items-center gap-3 mt-2">
            <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
              30天
            </span>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-sm" style={{ background: "var(--surface-hover)" }} />
              <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                未達成
              </span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-sm" style={{ background: habit.color }} />
              <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                已達成
              </span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-sm" style={{ background: habit.color + "88" }} />
              <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                🍅 ×1
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

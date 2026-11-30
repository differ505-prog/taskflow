"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Habit } from "@/lib/types";
import { getLocalToday, toLocalDateString } from "@/lib/dateUtils";
import { MONTH_NAMES, WEEKDAY_LABELS } from "./constants";

/** 取得某年月的日曆格（包含上月底空白 + 當月所有日） */
function getMonthGrid(year: number, month: number): (string | null)[] {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const grid: (string | null)[] = [];
  for (let i = 0; i < firstDay; i++) grid.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    grid.push(toLocalDateString(new Date(year, month, d)));
  }
  return grid;
}

export interface HabitCalendarProps {
  habits: Habit[];
  activeHabits: Habit[];
  checkinHabit: (id: string, date: string) => void;
  uncheckHabit: (id: string, date: string) => void;
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

export function HabitCalendar({
  habits,
  activeHabits,
  checkinHabit,
  uncheckHabit,
  selectedDate,
  onSelectDate,
}: HabitCalendarProps) {
  const today = getLocalToday();
  const now = new Date();

  // 嘗試將 viewYear / viewMonth 初始化為 selectedDate 所在的年月
  const selectedDateObj = new Date(selectedDate);
  const [viewYear, setViewYear] = useState(selectedDateObj.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDateObj.getMonth());

  const grid = useMemo(() => getMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const monthLabel = `${viewYear}年 ${MONTH_NAMES[viewMonth]}`;
  const isCurrentMonth = viewYear === now.getFullYear() && viewMonth === now.getMonth();

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else setViewMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else setViewMonth((m) => m + 1);
  };

  return (
    <div className="card px-5 py-4 relative">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={prevMonth}
          className="p-1.5 rounded-lg hover:bg-[var(--hover-bg)] transition-colors"
          aria-label="上個月"
        >
          <ChevronLeft className="w-4 h-4" style={{ color: "var(--text-secondary)" }} />
        </button>
        <div className="flex items-center gap-2">
          <span className="text-[14px] font-medium" style={{ color: "var(--text-primary)" }}>
            {monthLabel}
          </span>
          {!isCurrentMonth && (
            <button
              onClick={() => {
                setViewYear(now.getFullYear());
                setViewMonth(now.getMonth());
              }}
              className="px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors"
              style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
              aria-label="回到今天"
            >
              今天
            </button>
          )}
        </div>
        <button
          onClick={nextMonth}
          className="p-1.5 rounded-lg hover:bg-[var(--hover-bg)] transition-colors"
          aria-label="下個月"
        >
          <ChevronRight className="w-4 h-4" style={{ color: "var(--text-secondary)" }} />
        </button>
      </div>

      {/* Weekday labels */}
      <div className="grid grid-cols-7 mb-1">
        {WEEKDAY_LABELS.map((label, i) => (
          <div
            key={i}
            className="text-center text-[11px] font-medium py-1"
            style={{ color: i === 0 || i === 6 ? "var(--text-quaternary)" : "var(--text-tertiary)" }}
          >
            {label}
          </div>
        ))}
      </div>

      {/* Day grid */}
      <div className="grid grid-cols-7 gap-0.5">
        {grid.map((dateStr, idx) => {
          if (!dateStr) return <div key={`empty-${idx}`} />;
          const dayNum = parseInt(dateStr.split("-")[2], 10);
          const isToday = dateStr === today;
          const isFuture = dateStr > today;
          const isPast = dateStr < today;
          const dayCheckins = habits
            .filter((h) => !h.archivedAt && h.checkins.some((c) => c.date === dateStr && c.completed))
            .map((h) => ({ habit: h, checkin: h.checkins.find((c) => c.date === dateStr)! }));
          const dayAllHabits = activeHabits.filter((h) => !h.archivedAt);
          const dayCheckedIds = new Set(dayCheckins.map((d) => d.habit.id));

          return (
            <div
              key={dateStr}
              onClick={() => {
                if (!isFuture) onSelectDate(dateStr);
              }}
              className="relative flex flex-col items-center py-1.5 rounded-lg transition-colors select-none"
              style={{
                background:
                  dateStr === selectedDate
                    ? "var(--brand-tint)"
                    : isToday
                      ? "var(--surface-hover)"
                      : "transparent",
                cursor: isFuture ? "default" : "pointer",
                border: dateStr === selectedDate ? "1px solid var(--brand)" : "1px solid transparent",
              }}
            >
              <span
                className="text-[12px] font-medium"
                style={{
                  color: isToday
                    ? "var(--brand)"
                    : isFuture
                      ? "var(--text-quaternary)"
                      : isPast
                        ? "var(--text-secondary)"
                        : "var(--text-tertiary)",
                }}
              >
                {dayNum}
              </span>
              {/* Habit dots */}
              {!isFuture && dayCheckins.length > 0 && (
                <div className="flex flex-wrap justify-center gap-0.5 mt-0.5 max-w-[36px]">
                  {dayCheckins.slice(0, 3).map(({ habit }) => (
                    <div
                      key={habit.id}
                      className="w-2 h-2 rounded-full"
                      style={{ background: habit.color }}
                      title={`${habit.title} ${dateStr} ✓`}
                      aria-label={`${habit.title} ${dateStr} 已打卡`}
                    />
                  ))}
                  {dayCheckins.length > 3 && (
                    <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                      +{dayCheckins.length - 3}
                    </span>
                  )}
                </div>
              )}
              {/* Unchecked habits → tap to view day summary */}
              {!isFuture && (
                <div className="absolute inset-0 rounded-lg opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                  {dayCheckins.length === 0 && (
                    <div
                      className="w-4 h-4 rounded-full border border-dashed"
                      style={{ borderColor: "var(--text-quaternary)" }}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div
        className="flex items-center gap-4 mt-3 pt-3 border-t"
        style={{ borderColor: "var(--border)" }}
      >
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full" style={{ background: "var(--text-quaternary)" }} />
          <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
            未打卡
          </span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full" style={{ background: "var(--brand)" }} />
          <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
            已打卡
          </span>
        </div>
      </div>
    </div>
  );
}

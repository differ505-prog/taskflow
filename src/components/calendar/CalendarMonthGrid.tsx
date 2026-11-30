"use client";

import { format, isSameMonth, isToday } from "date-fns";
import { cleanHolidayName, getShortHolidayName } from "@/lib/icsImport";
import type { Task } from "@/lib/types";
import { CalendarDayCountBadge } from "./CalendarDayCountBadge";

export interface CalendarMonthGridProps {
  days: Date[];
  currentMonth: Date;
  selectedDate: string | null;
  getTasksForDay: (d: Date) => Task[];
  matchedDayHas: (tasks: Task[]) => boolean;
  hideRecurring: boolean;
  /** 外部日曆衝突 map(YYYY-MM-DD → 事件數) */
  externalDateCountMap: Record<string, number>;
  /** 官方台灣公開節日標題 map(YYYY-MM-DD → 標題陣列) */
  externalDateTitleMap: Record<string, string[]>;
  /** 是否至少加入了一個外部日曆(沒有的話不渲染指示器) */
  hasExternalCalendars: boolean;
  onSelectDate: (dateStr: string) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (day: Date) => void;
  /** 格子高度（desktop 56px / mobile 依內容） */
  rowHeight?: number;
}

/**
 * CalendarMonthGrid — 月視圖日期格（desktop 與 mobile 共用）
 */
export function CalendarMonthGrid({
  days,
  currentMonth,
  selectedDate,
  getTasksForDay,
  matchedDayHas,
  hideRecurring,
  externalDateCountMap,
  externalDateTitleMap,
  hasExternalCalendars,
  onSelectDate,
  onDragOver,
  onDrop,
  rowHeight,
}: CalendarMonthGridProps) {
  return (
    <div
      className="grid grid-cols-7 gap-px"
      style={{
        background: "var(--border)",
        gridTemplateRows: rowHeight
          ? `repeat(${Math.max(5, Math.ceil(days.length / 7))}, ${rowHeight}px)`
          : undefined,
      }}
    >
      {days.map((day, i) => {
        const isCurrentMonth = isSameMonth(day, currentMonth);
        const isToday_ = isToday(day);
        const isWeekend = day.getDay() === 0 || day.getDay() === 6;
        const dateStr = format(day, "yyyy-MM-dd");
        const dayTasks = getTasksForDay(day);
        const isSelected = selectedDate === dateStr;
        const isSearchMatch = matchedDayHas(dayTasks);
        const pendingTasks = dayTasks.filter((t) => t.status !== "done");
        const externalCount = hasExternalCalendars ? (externalDateCountMap[dateStr] ?? 0) : 0;
        const holidayTitle = externalDateTitleMap[dateStr]?.[0];
        // §部分族群假日:◇ 開頭(軍人節/教師節等)不算全民假日,日期數字不上色,只留標籤
        const isFullHoliday = holidayTitle && !holidayTitle.startsWith("◇");
        const cleanTitle = holidayTitle ? cleanHolidayName(holidayTitle) : "";
        const shortTitle = holidayTitle ? getShortHolidayName(holidayTitle) : "";

        return (
          <div
            key={i}
            className="relative flex flex-col transition-colors duration-150 cursor-pointer"
            style={{
              background: isSelected
                ? "var(--brand-tint)"
                : isCurrentMonth
                  ? "var(--surface)"
                  : "var(--surface-muted)",
              minHeight: rowHeight ?? 56,
            }}
            onClick={() => onSelectDate(dateStr)}
            onDragOver={onDragOver}
            onDrop={onDrop ? () => onDrop(day) : undefined}
          >
            <div className="flex flex-row items-center justify-between px-1 pt-0.5">
              <span
                className="w-5 h-5 flex items-center justify-center rounded-full text-[11px]"
                style={
                  isToday_
                    ? {
                        background: "var(--brand)",
                        color: "var(--brand-foreground)",
                        fontWeight: 600,
                      }
                    : isCurrentMonth
                      ? {
                          color: isWeekend || isFullHoliday
                            ? "var(--status-danger)"
                            : "var(--text-primary)",
                          fontWeight: isFullHoliday ? 600 : 500,
                        }
                      : { color: "var(--text-tertiary)" }
                }
              >
                {format(day, "d")}
              </span>
              {/* 外部日曆衝突指示(§26 邊界 1.1)— 右上角灰色小圓點 */}
              {externalCount > 0 && (
                <span
                  className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                  style={{ background: "var(--text-tertiary)" }}
                  aria-label={`該日另有 ${externalCount} 個外部行程`}
                  title={`那天另有 ${externalCount} 個外部行程(Google/Apple 日曆)`}
                />
              )}
            </div>

            {/* 中間：待辦數量或搜尋命中（方案 A+B） */}
            <div className="flex-1 min-h-0 px-1 flex items-center justify-center">
              <CalendarDayCountBadge
                dateStr={dateStr}
                pendingTasks={pendingTasks}
                hideRecurring={hideRecurring}
                isSearchMatch={isSearchMatch}
              />
            </div>

            {/* 底部：節日精簡標籤（方案 A：去 emoji，2~3 字膠囊標籤） */}
            {holidayTitle && (
              <div className="mt-auto px-0.5 pb-0.5 w-full flex justify-center">
                <span
                  className="truncate text-[11px] font-semibold leading-none px-1 py-0.5 rounded text-center block max-w-full"
                  style={
                    isFullHoliday
                      ? {
                          color: "var(--status-danger)",
                          background: "color-mix(in srgb, var(--status-danger) 14%, transparent)",
                          border: "1px solid color-mix(in srgb, var(--status-danger) 24%, transparent)",
                        }
                      : {
                          color: "var(--text-secondary)",
                          background: "var(--surface-muted)",
                          border: "1px solid var(--border)",
                        }
                  }
                  title={cleanTitle}
                  aria-label={`台灣節日：${cleanTitle}`}
                >
                  {shortTitle}
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

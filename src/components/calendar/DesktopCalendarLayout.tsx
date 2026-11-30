"use client";

import type { Task } from "@/lib/types";
import { TaskDetailPanel } from "@/components/TaskDetailPanel";
import { CalendarMonthGrid } from "./CalendarMonthGrid";
import { CalendarMonthHeader, CalendarWeekdayHeader } from "./CalendarMonthHeader";
import { CalendarRecurringToolbar } from "./CalendarRecurringToolbar";
import { CalendarDayTaskList } from "./CalendarDayTaskList";

export interface DesktopCalendarLayoutProps {
  days: Date[];
  currentMonth: Date;
  selectedDate: string | null;
  tasks: Task[];
  selectedTaskId: string | null;
  onSelectDate: (d: string | null) => void;
  onSelectTaskId: (id: string | null) => void;
  onSelectTask: (id: string) => void; // Bug 2 fix：同步到 context
  onToggleStatus: (id: string) => void;
  onDelete: (id: string) => void;
  onQuickAdd: (dateStr: string, title: string) => void;
  onOpenTaskForm: () => void;
  prevMonth: () => void;
  nextMonth: () => void;
  resetMonth: () => void;
  getTasksForDay: (d: Date) => Task[];
  matchedDayHas: (tasks: Task[]) => boolean;
  searchQuery: string;
  /** 外部日曆衝突 map(YYYY-MM-DD → 事件數) */
  externalDateCountMap: Record<string, number>;
  /** 官方台灣公開節日標題 map(YYYY-MM-DD → 標題陣列) */
  externalDateTitleMap: Record<string, string[]>;
  /** 是否至少加入了一個外部日曆(沒有的話不渲染指示器) */
  hasExternalCalendars: boolean;
  isTaiwanSubscribed: boolean;
  onAddTaiwanHolidays: () => void;
  hideRecurring: boolean;
  onToggleHideRecurring: () => void;
}

/**
 * DesktopCalendarLayout — Desktop 三欄佈局（月曆 / 任務列表 / 任務詳情）
 */
export function DesktopCalendarLayout({
  days,
  currentMonth,
  selectedDate,
  tasks,
  selectedTaskId,
  onSelectDate,
  onSelectTaskId,
  onSelectTask,
  onToggleStatus,
  onDelete,
  onQuickAdd,
  onOpenTaskForm,
  prevMonth,
  nextMonth,
  resetMonth,
  getTasksForDay,
  matchedDayHas,
  externalDateCountMap,
  externalDateTitleMap,
  hasExternalCalendars,
  hideRecurring,
  onToggleHideRecurring,
}: DesktopCalendarLayoutProps) {
  const selectedTask = tasks.find((t) => t.id === selectedTaskId) ?? null;

  return (
    <div className="flex flex-row h-full overflow-hidden">
      {/* 左欄：日曆 */}
      <div
        className="flex-shrink-0 border-r overflow-y-auto overscroll-contain p-6"
        style={{ borderColor: "var(--border)", background: "var(--surface)" }}
      >
        <CalendarMonthHeader
          currentMonth={currentMonth}
          prevMonth={prevMonth}
          nextMonth={nextMonth}
          resetMonth={resetMonth}
          onOpenTaskForm={onOpenTaskForm}
        />

        <CalendarRecurringToolbar
          hideRecurring={hideRecurring}
          onToggleHideRecurring={onToggleHideRecurring}
        />

        <CalendarWeekdayHeader />

        <CalendarMonthGrid
          days={days}
          currentMonth={currentMonth}
          selectedDate={selectedDate}
          getTasksForDay={getTasksForDay}
          matchedDayHas={matchedDayHas}
          hideRecurring={hideRecurring}
          externalDateCountMap={externalDateCountMap}
          externalDateTitleMap={externalDateTitleMap}
          hasExternalCalendars={hasExternalCalendars}
          onSelectDate={onSelectDate}
          rowHeight={56}
        />
      </div>

      {/* 中欄：任務列表 */}
      <CalendarDayTaskList
        selectedDate={selectedDate}
        tasks={tasks}
        selectedTaskId={selectedTaskId}
        hideRecurring={hideRecurring}
        onSelectTaskId={onSelectTaskId}
        onSelectTask={onSelectTask}
        onToggleStatus={onToggleStatus}
        onDelete={onDelete}
        onQuickAdd={onQuickAdd}
        onToggleHideRecurring={onToggleHideRecurring}
        externalDateTitleMap={externalDateTitleMap}
        getTasksForDay={getTasksForDay}
      />

      {/* 右欄：任務詳情面板 */}
      {selectedTask && (
        <div
          className="w-[480px] flex-shrink-0 border-l overflow-hidden"
          style={{ borderColor: "var(--border)", background: "var(--surface)" }}
        >
          <div className="h-full overflow-y-auto overscroll-contain">
            <TaskDetailPanel
              taskId={selectedTaskId ?? ""}
              onClose={() => onSelectTaskId(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

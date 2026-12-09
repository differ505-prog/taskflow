"use client";

import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useApp } from "@/lib/AppContext";
import { Task } from "@/lib/types";
import { format } from "date-fns";
import { toast } from "sonner";
import { TAIWAN_HOLIDAYS_ICS_URL } from "@/lib/icsImport";
import { translateIcsError } from "@/lib/errorMessages";
import { haptic } from "@/lib/haptics";
import { useMonthGrid } from "@/hooks/useMonthGrid";
import { useExternalCalendar } from "@/hooks/useExternalCalendar";
import type { SharedListData } from "@/lib/storage";
import { TaskForm } from "./TaskForm";
import { CalendarMonthGrid } from "./calendar/CalendarMonthGrid";
import { CalendarMonthHeader, CalendarWeekdayHeader } from "./calendar/CalendarMonthHeader";
import { CalendarRecurringToolbar } from "./calendar/CalendarRecurringToolbar";
import { CalendarTaskSheetMobile } from "./calendar/CalendarTaskSheetMobile";
import { DesktopCalendarLayout } from "./calendar/DesktopCalendarLayout";

const HIDE_RECURRING_STORAGE_KEY = "calendar_hideRecurring";

interface CalendarViewProps {
  /** YYYY-MM-DD;null = 不顯示 sheet。由 AppLayout 統一管理(§26 O' ESC 死鎖防護)。 */
  selectedDate: string | null;
  /** 點日期時呼叫,由 AppLayout 提供 setter(狀態提升,避免與 useBottomSheet 雙 state 死鎖) */
  onSelectDate: (dateStr: string | null) => void;
  /** Bug 2 fix：日曆選中任務改用 ID（由 AppLayout local state 管理） */
  selectedTaskId: string | null;
  /** Bug 2 fix：日曆選中任務時更新 context（同步 detail panel） */
  onSelectTaskId: (id: string | null) => void;
  /** 從 AppLayout 傳入,區分 desktop/mobile 渲染策略 */
  isMobile: boolean;
  /** 由 AppLayout 傳入的 mobile 漢堡觸發器(§13 最小變更:不把 sidebar state 上抬到 context) */
  onOpenMobileSidebar?: () => void;
}

export function CalendarView({
  selectedDate,
  onSelectDate,
  selectedTaskId,
  onSelectTaskId,
  isMobile,
  onOpenMobileSidebar,
}: CalendarViewProps) {
  const {
    tasks,
    sharedLists,
    updateTask,
    updateSharedTask,
    completeTask,
    addTask,
    deleteTask,
    deleteSharedTask,
    searchQuery,
    selectTask,
  } = useApp();
  const findSharedListIdForTask = useCallback(
    (taskId: string): string | undefined => {
      for (const [listId, data] of Object.entries(sharedLists) as [string, SharedListData][]) {
        if (data.tasks.some((t: Task) => t.id === taskId)) return listId;
      }
      return undefined;
    },
    [sharedLists],
  );
  const handleToggleTaskStatus = useCallback(
    (taskId: string) => {
      const sharedListId = findSharedListIdForTask(taskId);
      if (sharedListId) {
        const task = sharedLists[sharedListId]?.tasks.find((t: Task) => t.id === taskId);
        if (!task) return;
        const nextDone = task.status !== "done";
        updateSharedTask(sharedListId, taskId, {
          status: nextDone ? "done" : "todo",
          completedAt: nextDone ? new Date().toISOString() : undefined,
        });
        return;
      }
      completeTask(taskId);
    },
    [findSharedListIdForTask, sharedLists, updateSharedTask, completeTask],
  );
  const handleDeleteTask = useCallback(
    (taskId: string) => {
      const sharedListId = findSharedListIdForTask(taskId);
      if (sharedListId) {
        deleteSharedTask(sharedListId, taskId);
      } else {
        void deleteTask(taskId);
      }
    },
    [findSharedListIdForTask, deleteSharedTask, deleteTask],
  );
  const allTasks = useMemo(() => {
    const sharedTasks = Object.values(sharedLists || {}).flatMap((listData) => listData.tasks);
    return [...tasks, ...sharedTasks];
  }, [tasks, sharedLists]);
  const [mounted, setMounted] = useState(false);
  const [hideRecurring, setHideRecurring] = useState(false);

  const toggleHideRecurring = useCallback(() => {
    setHideRecurring((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(HIDE_RECURRING_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    haptic("selection");
  }, []);

  // ─── 月視圖邏輯抽出 useMonthGrid(§A1 整合:共用元件+hook)───
  const {
    days,
    currentMonth,
    prevMonth: hookPrevMonth,
    nextMonth: hookNextMonth,
    resetMonth,
    getTasksForDay,
    matchedDayHas,
    handleDragOver,
    handleDrop: hookHandleDrop,
    draggingTaskId,
    swipeTouchHandlers,
  } = useMonthGrid({
    tasks: allTasks,
    searchQuery,
    onUpdateTaskDates: (taskId, startDate, dueDate) => {
      let targetSharedListId: string | undefined;
      for (const [listId, data] of Object.entries(sharedLists) as [string, SharedListData][]) {
        if (data.tasks.some((t: Task) => t.id === taskId)) {
          targetSharedListId = listId;
          break;
        }
      }
      if (targetSharedListId) {
        updateSharedTask(targetSharedListId, taskId, { startDate, dueDate });
      } else {
        updateTask(taskId, { startDate, dueDate });
      }
    },
    enableSwipe: true,
  });

  // 外部日曆衝突指示(§26 邊界 1.1:灰色圓點,不暴露事件名稱/時間)
  const externalCal = useExternalCalendar();

  // 包裝 swipe handlers — 月曆月切換觸發 haptic 提示
  const handleSwipeTouchStart = useCallback(
    swipeTouchHandlers.onTouchStart,
    [swipeTouchHandlers.onTouchStart],
  );
  const handleSwipeTouchMove = useCallback(
    swipeTouchHandlers.onTouchMove,
    [swipeTouchHandlers.onTouchMove],
  );
  const handleSwipeTouchEnd = useCallback(() => {
    // 月切換 haptic 提示交給 currentMonth 變化的 useEffect 觸發(避免在未達門檻時誤觸)
    swipeTouchHandlers.onTouchEnd();
  }, [swipeTouchHandlers]);

  // 月切換 haptic 提示
  const prevMonthRef = useRef(currentMonth);
  useEffect(() => {
    if (prevMonthRef.current.getTime() !== currentMonth.getTime()) {
      haptic("selection");
      prevMonthRef.current = currentMonth;
    }
  }, [currentMonth]);

  // 本地 TaskForm state — 與 QuadrantRadarView 同樣 own-state pattern
  // 已選定日期 → 預填 dueDate = selectedDate;否則 = 今日
  const initialDate = selectedDate ?? new Date().toISOString().slice(0, 10);
  const [quickFormPrefillDueDate, setQuickFormPrefillDueDate] = useState(initialDate);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const openTaskForm = useCallback(() => {
    setQuickFormPrefillDueDate(selectedDate ?? new Date().toISOString().slice(0, 10));
    setIsFormOpen(true);
  }, [selectedDate]);

  useEffect(() => {
    setMounted(true);
    try {
      if (localStorage.getItem(HIDE_RECURRING_STORAGE_KEY) === "true") {
        setHideRecurring(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // selectedDate 持久化 (從 AppLayout 接手 — 之前在這裡 useState,因 §26 O' 死鎖改提升到 AppLayout)
  useEffect(() => {
    if (selectedDate) {
      localStorage.setItem("calendar_selectedDate", selectedDate);
    } else {
      localStorage.removeItem("calendar_selectedDate");
    }
  }, [selectedDate]);

  const isTaiwanSubscribed = externalCal.urls.includes(TAIWAN_HOLIDAYS_ICS_URL);
  const handleAddTaiwanHolidays = async () => {
    if (isTaiwanSubscribed) return;
    const result = await externalCal.addUrl(TAIWAN_HOLIDAYS_ICS_URL);
    if (result.ok) {
      toast.success(`✨ 已訂閱台灣節日（${result.eventCount ?? 0} 個事件）`);
    } else {
      toast.error(translateIcsError(new Error(result.error ?? ""), "訂閱失敗"));
    }
  };

  const submitQuickAdd = (dateStr: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    addTask({
      title: trimmed,
      priority: "delegate",
      status: "todo",
      startDate: dateStr,
      dueDate: dateStr,
      tags: [],
    });
  };

  // [§A1 整合] CalendarView 原本 handleDrop 在「找不到 task 時」會直接更新 dueDate;
  // useMonthGrid 的 hook 版本只保留 lengthDays 統一規則。
  // 這裡維持原本 CalendarView 行為:找不到 task 時也設 dueDate。
  const handleDrop = (date: Date) => {
    if (!draggingTaskId) return;
    const dateStr = format(date, "yyyy-MM-dd");
    const task = tasks.find((t) => t.id === draggingTaskId);
    if (!task) {
      // 保留原本行為:直接設 dueDate(即使 task 找不到也視為「放下到某天」)
      let targetSharedListId: string | undefined;
      for (const [listId, data] of Object.entries(sharedLists) as [string, SharedListData][]) {
        if (data.tasks.some((t) => t.id === draggingTaskId)) {
          targetSharedListId = listId;
          break;
        }
      }
      if (targetSharedListId) {
        updateSharedTask(targetSharedListId, draggingTaskId, {
          startDate: dateStr,
          dueDate: dateStr,
        });
      } else {
        updateTask(draggingTaskId, { startDate: dateStr, dueDate: dateStr });
      }
      return;
    }
    // 否則用 hook 統一規則(保留 lengthDays)
    hookHandleDrop(date);
  };

  const taskForm = (
    <TaskForm
      isOpen={isFormOpen}
      onClose={() => setIsFormOpen(false)}
      onSubmit={(data) => {
        addTask(data);
        setIsFormOpen(false);
      }}
      initialData={null}
      currentView="calendar"
      initialStatus="todo"
    />
  );

  // ─── Desktop 三欄佈局 ───────────────────────────────
  if (!isMobile) {
    return (
      <>
        <DesktopCalendarLayout
          days={days}
          currentMonth={currentMonth}
          selectedDate={selectedDate}
          tasks={allTasks}
          selectedTaskId={selectedTaskId}
          onSelectDate={onSelectDate}
          onSelectTaskId={(id) => {
            onSelectTaskId(id);
            selectTask(id);
          }}
          onSelectTask={selectTask}
          onToggleStatus={handleToggleTaskStatus}
          onDelete={handleDeleteTask}
          onQuickAdd={submitQuickAdd}
          onOpenTaskForm={openTaskForm}
          prevMonth={hookPrevMonth}
          nextMonth={hookNextMonth}
          resetMonth={resetMonth}
          getTasksForDay={getTasksForDay}
          matchedDayHas={matchedDayHas}
          searchQuery={searchQuery}
          externalDateCountMap={externalCal.dateCountMap}
          externalDateTitleMap={externalCal.dateTitleMap}
          hasExternalCalendars={externalCal.urls.length > 0}
          isTaiwanSubscribed={isTaiwanSubscribed}
          onAddTaiwanHolidays={handleAddTaiwanHolidays}
          hideRecurring={hideRecurring}
          onToggleHideRecurring={toggleHideRecurring}
        />
        {taskForm}
      </>
    );
  }

  // ─── Mobile: 維持原有日曆 + bottom sheet ────────────
  return (
    <div
      className="flex flex-col h-full"
      onTouchStart={handleSwipeTouchStart}
      onTouchMove={handleSwipeTouchMove}
      onTouchEnd={handleSwipeTouchEnd}
    >
      <div className="flex-1 min-h-0 p-4 md:p-6 flex flex-col overflow-hidden flex-shrink-0">
        <CalendarMonthHeader
          currentMonth={currentMonth}
          prevMonth={hookPrevMonth}
          nextMonth={hookNextMonth}
          resetMonth={resetMonth}
          onOpenTaskForm={openTaskForm}
          onOpenMobileSidebar={onOpenMobileSidebar}
        />

        {!isTaiwanSubscribed && (
          <div
            className="mb-3 p-3 rounded-xl flex items-center justify-between"
            style={{
              background: "color-mix(in srgb, var(--brand) 8%, transparent)",
              border: "1px solid color-mix(in srgb, var(--brand) 20%, transparent)",
            }}
          >
            <div className="flex items-center gap-2">
              <span className="text-base">🇹🇼</span>
              <span className="text-[13px] font-medium" style={{ color: "var(--brand)" }}>
                想在日曆上看到台灣節日嗎？
              </span>
            </div>
            <button
              onClick={handleAddTaiwanHolidays}
              className="px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-transform active:scale-95"
              style={{ background: "var(--brand)", color: "var(--brand-foreground)" }}
            >
              一鍵加入
            </button>
          </div>
        )}

        {/* 方案 A 圖例 + 方案 B 一鍵隱藏重複 */}
        <CalendarRecurringToolbar
          hideRecurring={hideRecurring}
          onToggleHideRecurring={toggleHideRecurring}
        />

        <CalendarWeekdayHeader />

        <CalendarMonthGrid
          days={days}
          currentMonth={currentMonth}
          selectedDate={selectedDate}
          getTasksForDay={getTasksForDay}
          matchedDayHas={matchedDayHas}
          hideRecurring={hideRecurring}
          externalDateCountMap={externalCal.dateCountMap}
          externalDateTitleMap={externalCal.dateTitleMap}
          hasExternalCalendars={externalCal.urls.length > 0}
          onSelectDate={onSelectDate}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          rowHeight={56}
        />
      </div>

      {/* Mobile bottom sheet — 僅 mobile 渲染 */}
      <CalendarTaskSheetMobile
        selectedDate={mounted ? selectedDate : null}
        onClose={() => onSelectDate(null)}
        tasks={allTasks}
        selectedTaskId={selectedTaskId}
        onSelectTaskId={(id) => {
          onSelectTaskId(id);
          selectTask(id);
        }}
        onQuickAdd={submitQuickAdd}
        onToggleStatus={handleToggleTaskStatus}
        onDelete={handleDeleteTask}
        externalDateTitleMap={externalCal.dateTitleMap}
        hideRecurring={hideRecurring}
        onToggleHideRecurring={toggleHideRecurring}
      />

      {taskForm}
    </div>
  );
}

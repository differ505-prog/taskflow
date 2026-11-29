"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/Button";
import { useApp } from "@/lib/AppContext";
import { Task } from "@/lib/types";
import { format, isToday, isSameMonth, parseISO } from "date-fns";
import { zhTW } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Plus, X, ChevronDown, ChevronRight as ChevronRightSm, Maximize2, Minimize2, Trash2, Repeat } from "lucide-react";
import { TaskDetailPanel } from "./TaskDetailPanel";
import { SwipeableTaskCard } from "./SwipeableTaskCard";
import { TaskForm } from "./TaskForm";
import { toast } from "sonner";
import { TAIWAN_HOLIDAYS_ICS_URL, cleanHolidayName, getShortHolidayName } from "@/lib/icsImport";
import { translateIcsError } from "@/lib/errorMessages";
import { useBottomSheet } from "@/hooks/useBottomSheet";
import { useRef } from "react";
import { haptic } from "@/lib/haptics";
import { useMonthGrid } from "@/hooks/useMonthGrid";
import { useExternalCalendar } from "@/hooks/useExternalCalendar";
import { TodayIllustration } from "@/illustrations/EmptyStateIllustrations";
import { isFlexibleOnDate, partitionAndSortDayTasks } from "@/lib/smartReschedule";
import { SourcePlanBadge } from "./SourcePlanBadge";

const HIDE_RECURRING_STORAGE_KEY = "calendar_hideRecurring";

/**
 * 月視圖單格任務指示（方案 1 視覺權重分級 + 一鍵只看硬排程）
 * - 有硬排程（單日任務 / 跨日截止日）：實心主色圓（另有彈性任務時旁加極小淡灰圓點）
 * - 僅彈性任務（重複 / 跨日中間日）且未隱藏：退居淡灰虛線空心圓
 * - 「只看硬排程」開啟時：僅彈性日直接留白
 */
function CalendarDayCountBadge({
  dateStr,
  pendingTasks,
  hideRecurring,
  isSearchMatch,
}: {
  dateStr: string;
  pendingTasks: Task[];
  hideRecurring: boolean;
  isSearchMatch: boolean;
}) {
  const hardCount = pendingTasks.filter((t) => !isFlexibleOnDate(t, dateStr)).length;
  const flexibleCount = pendingTasks.length - hardCount;

  if (hardCount > 0) {
    const hasExtraFlexible = !hideRecurring && flexibleCount > 0;
    const label = hasExtraFlexible
      ? `${hardCount} 項單日／截止任務，另有 ${flexibleCount} 項重複或跨日進行中`
      : `${hardCount} 項單日／截止未完成任務`;
    return (
      <span className="inline-flex items-center gap-0.5" title={label} aria-label={label}>
        <span
          className="min-w-[17px] h-[17px] flex items-center justify-center rounded-full text-[11px] font-semibold px-1"
          style={{ background: "var(--brand)", color: "var(--brand-foreground)" }}
        >
          {hardCount}
        </span>
        {hasExtraFlexible && (
          <span
            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
            style={{ background: "var(--text-tertiary)", opacity: 0.65 }}
            aria-hidden="true"
          />
        )}
      </span>
    );
  }

  if (!hideRecurring && flexibleCount > 0) {
    const label = `僅 ${flexibleCount} 項重複或跨日進行中任務（可彈性安排）`;
    return (
      <span
        className="min-w-[17px] h-[17px] flex items-center justify-center rounded-full text-[11px] font-medium px-1"
        style={{
          border: "1px dashed var(--text-tertiary)",
          color: "var(--text-tertiary)",
          background: "transparent",
        }}
        title={label}
        aria-label={label}
      >
        {flexibleCount}
      </span>
    );
  }

  if (isSearchMatch) {
    return (
      <span className="text-[11px] font-medium" style={{ color: "var(--brand)" }}>
        ✓
      </span>
    );
  }

  return null;
}

/**
 * 月視圖輔助列：左側圖例 + 右側一鍵「只看硬排程」切換
 */
function CalendarRecurringToolbar({
  hideRecurring,
  onToggleHideRecurring,
}: {
  hideRecurring: boolean;
  onToggleHideRecurring: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 mb-2.5 flex-shrink-0">
      <div className="flex items-center gap-3 min-w-0 text-[11px]" style={{ color: "var(--text-tertiary)" }}>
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
        title={hideRecurring ? "目前僅顯示單日與截止日，點擊恢復顯示全部" : "隱藏重複與跨日中間日，快速找出空檔日"}
      >
        <Repeat className="w-3 h-3" aria-hidden="true" />
        <span>只看硬排程</span>
      </button>
    </div>
  );
}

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

interface CalendarViewCallbacks {
  /** 開啟新增任務 TaskForm 的 setter（由外層持有,§13 最小變更 — 避免把 state 上抬到 AppLayout） */
  onOpenTaskForm: () => void;
  /** 是否已選定日期 — 用來讓 CTA 在已選日期時預填該日期 */
  hasSelectedDate: boolean;
}

export function CalendarView({
  selectedDate,
  onSelectDate,
  selectedTaskId,
  onSelectTaskId,
  isMobile,
  onOpenMobileSidebar,
}: CalendarViewProps) {
  const { tasks, sharedLists, updateTask, updateSharedTask, toggleTaskStatus, completeTask, addTask, deleteTask, searchQuery, selectTask } = useApp();
  const allTasks = useMemo(() => {
    const sharedTasks = Object.values(sharedLists || {}).flatMap((listData) => listData.tasks);
    return [...tasks, ...sharedTasks];
  }, [tasks, sharedLists]);
  // Bug 2 fix：從 ID 派生出 task（避免 snapshot 過時問題）
  const selectedTask = useMemo(
    () => allTasks.find((t) => t.id === selectedTaskId) ?? null,
    [selectedTaskId, allTasks]
  );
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
      for (const [listId, data] of Object.entries(sharedLists) as [string, import("@/lib/storage").SharedListData][]) {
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
  const prevMonth = () => {
    hookPrevMonth();
  };
  const nextMonth = () => {
    hookNextMonth();
  };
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

  const handleDayClick = (dateStr: string) => {
    onSelectDate(dateStr);
  };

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
      
      // try to find if it's shared
      let targetSharedListId: string | undefined;
      for (const [listId, data] of Object.entries(sharedLists) as [string, import("@/lib/storage").SharedListData][]) {
        if (data.tasks.some(t => t.id === draggingTaskId)) {
          targetSharedListId = listId;
          break;
        }
      }
      if (targetSharedListId) {
        updateSharedTask(targetSharedListId, draggingTaskId, { startDate: dateStr, dueDate: dateStr });
      } else {
        updateTask(draggingTaskId, { startDate: dateStr, dueDate: dateStr });
      }
      return;
    }
    // 否則用 hook 統一規則(保留 lengthDays)
    hookHandleDrop(date);
  };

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
        onSelectTaskId={(id) => { onSelectTaskId(id); selectTask(id); }}
        onSelectTask={selectTask}
        onToggleStatus={completeTask}
        onDelete={deleteTask}
        onQuickAdd={submitQuickAdd}
        onOpenTaskForm={openTaskForm}
        prevMonth={prevMonth}
        nextMonth={nextMonth}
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
      {/* Desktop 新增任務 TaskForm — 與 mobile layout 共用同一個 isOpen state */}
      <TaskForm
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={(data) => { addTask(data); setIsFormOpen(false); }}
        initialData={null}
        currentView="calendar"
        initialStatus="todo"
      />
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
        {/* Month header */}
        <div className="flex items-center justify-between mb-4 md:mb-5 flex-shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {isMobile && onOpenMobileSidebar && (
              <button
                onClick={onOpenMobileSidebar}
                className="md:hidden p-2 rounded-xl press-effect touch-target flex-shrink-0"
                style={{ color: "var(--text-primary)", background: "var(--surface-muted)" }}
                aria-label="開啟側邊欄"
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                  <path d="M2 4.5h14M2 9h14M2 13.5h14" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                </svg>
              </button>
            )}
            <h1 className="text-[18px] font-semibold truncate" style={{ color: "var(--text-primary)" }}>
              {format(currentMonth, "yyyy 年 M 月", { locale: zhTW })}
            </h1>
            <span
              className="hidden sm:inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold flex-shrink-0"
              style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
              aria-label="日曆視圖定位為戰報"
              title="戰報：看見已排程的任務"
            >
              <svg aria-hidden width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6" />
                <path d="M16 13H8" />
                <path d="M16 17H8" />
                <path d="M10 9H8" />
              </svg>
              戰報
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={prevMonth}
              className="p-2 rounded-xl hover:bg-[var(--hover-bg)] transition-colors"
              style={{ color: "var(--text-secondary)" }}
              aria-label="上個月"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={resetMonth}
              className="px-3 py-1.5 rounded-xl text-[13px] font-medium hover:bg-[var(--hover-bg)] transition-colors"
              style={{ color: "var(--text-secondary)" }}
            >
              今天
            </button>
            <button
              onClick={nextMonth}
              className="p-2 rounded-xl hover:bg-[var(--hover-bg)] transition-colors"
              style={{ color: "var(--text-secondary)" }}
              aria-label="下個月"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            {/* 新增任務 CTA — Calendar view 永遠有入口（與 Quadrant header 一致） */}
            <button
              type="button"
              onClick={openTaskForm}
              className="p-2 rounded-xl hover:bg-[var(--hover-bg)] transition-colors"
              style={{ color: "var(--brand)" }}
              aria-label="新增任務"
              title="新增任務"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        </div>


        {!isTaiwanSubscribed && (
          <div className="mb-3 p-3 rounded-xl flex items-center justify-between" style={{ background: "color-mix(in srgb, var(--brand) 8%, transparent)", border: "1px solid color-mix(in srgb, var(--brand) 20%, transparent)" }}>
            <div className="flex items-center gap-2">
              <span className="text-base">🇹🇼</span>
              <span className="text-[13px] font-medium" style={{ color: "var(--brand)" }}>想在日曆上看到台灣節日嗎？</span>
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

        {/* Weekday headers */}
        <div className="grid grid-cols-7 mb-2 flex-shrink-0">
          {["日", "一", "二", "三", "四", "五", "六"].map((d, i) => (
            <div
              key={d}
              className="text-center text-[12px] font-medium py-2"
              style={{ color: (i === 0 || i === 6) ? "var(--status-danger)" : "var(--text-tertiary)" }}
            >
              {d}
            </div>
          ))}
        </div>

        {/* Calendar cells */}
        <div
          className="grid grid-cols-7 grid-rows-6 gap-px overflow-hidden"
          style={{
            background: "var(--border)",
            gridTemplateRows: `repeat(${Math.max(5, Math.ceil(days.length / 7))}, 56px)`,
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
            const externalCount = externalCal.dateCountMap[dateStr] ?? 0;
            const holidayTitle = externalCal.dateTitleMap[dateStr]?.[0];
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
                  minHeight: 56,
                }}
                onClick={() => handleDayClick(dateStr)}
                onDragOver={handleDragOver}
                onDrop={() => handleDrop(day)}
              >
                <div className="flex flex-row items-center justify-between px-1 pt-0.5">
                  <span
                    className="w-5 h-5 flex items-center justify-center rounded-full text-[11px]"
                    style={
                      isToday_
                        ? { background: "var(--brand)", color: "var(--brand-foreground)", fontWeight: 600 }
                        : isCurrentMonth
                        ? {
                            color: (isWeekend || isFullHoliday) ? "var(--status-danger)" : "var(--text-primary)",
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
      </div>

      {/* Mobile bottom sheet — 僅 mobile 渲染 */}
      <CalendarTaskSheetMobile
        selectedDate={mounted ? selectedDate : null}
        onClose={() => onSelectDate(null)}
        tasks={allTasks}
        selectedTaskId={selectedTaskId}
        onSelectTaskId={(id) => { onSelectTaskId(id); selectTask(id); }}
        onQuickAdd={submitQuickAdd}
        externalDateTitleMap={externalCal.dateTitleMap}
        hideRecurring={hideRecurring}
        onToggleHideRecurring={toggleHideRecurring}
      />

      {/* 新增任務 TaskForm（與 quickAdd 的 selectedDate 預填邏輯一致：
          - 已選日期 → 預填 dueDate = selectedDate
          - 未選 → 預填今日 */}
      <TaskForm
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={(data) => { addTask(data); setIsFormOpen(false); }}
        initialData={null}
        currentView="calendar"
        initialStatus="todo"
      />
    </div>
  );
}

// ─── Desktop 三欄佈局 ──────────────────────────────────────
interface DesktopCalendarLayoutProps {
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

function DesktopCalendarLayout({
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
  isTaiwanSubscribed,
  onAddTaiwanHolidays,
  hideRecurring,
  onToggleHideRecurring,
}: DesktopCalendarLayoutProps) {
  // Bug 2 fix：從 ID 派生出 selectedTask（避免 snapshot 過時）
  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [selectedTaskId, tasks]
  );

  const rawSelectedDateTasks = useMemo(() => {
    if (!selectedDate) return [];
    return getTasksForDay(parseISO(selectedDate));
  }, [selectedDate, getTasksForDay]);

  const hiddenRecurringCount = useMemo(
    () => (hideRecurring && selectedDate ? rawSelectedDateTasks.filter((t) => isFlexibleOnDate(t, selectedDate)).length : 0),
    [hideRecurring, selectedDate, rawSelectedDateTasks]
  );

  const selectedDateTasks = useMemo(
    () => (hideRecurring && selectedDate ? rawSelectedDateTasks.filter((t) => !isFlexibleOnDate(t, selectedDate)) : rawSelectedDateTasks),
    [hideRecurring, selectedDate, rawSelectedDateTasks]
  );

  const todo = selectedDateTasks.filter((t) => t.status !== "done");
  const { hard: hardTodo, flexible: flexibleTodo } = useMemo(
    () => (selectedDate ? partitionAndSortDayTasks(todo, selectedDate) : { hard: [], flexible: [] }),
    [todo, selectedDate]
  );
  const done = selectedDateTasks.filter((t) => t.status === "done");

  const [doneExpanded, setDoneExpanded] = useState<Record<string, boolean>>({});
  const [quickAddTitle, setQuickAddTitle] = useState("");
  const quickAddInputRef = useRef<HTMLInputElement | null>(null);

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickAddTitle.trim() && selectedDate) {
      onQuickAdd(selectedDate, quickAddTitle);
      setQuickAddTitle("");
    }
  };

  // selectedDate 變化 → 清空 quickAdd + 聚焦
  useEffect(() => {
    setQuickAddTitle("");
    if (selectedDate && quickAddInputRef.current) {
      setTimeout(() => quickAddInputRef.current?.focus(), 100);
    }
  }, [selectedDate]);

  const dateObj = selectedDate ? parseISO(selectedDate) : null;

  return (
    <div className="flex flex-row h-full overflow-hidden">
      {/* 左欄：日曆 */}
      <div className="flex-shrink-0 border-r overflow-y-auto overscroll-contain p-6" style={{ borderColor: "var(--border)", background: "var(--surface)" }}>
        {/* Month header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <h1 className="text-[18px] font-semibold" style={{ color: "var(--text-primary)" }}>
              {format(currentMonth, "yyyy 年 M 月", { locale: zhTW })}
            </h1>
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
              style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
              aria-label="日曆視圖定位為戰報"
              title="戰報：看見已排程的任務"
            >
              <svg aria-hidden width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6" />
                <path d="M16 13H8" />
                <path d="M16 17H8" />
                <path d="M10 9H8" />
              </svg>
              戰報
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={prevMonth}
              className="p-2 rounded-xl hover:bg-[var(--hover-bg)] transition-colors"
              style={{ color: "var(--text-secondary)" }}
              aria-label="上個月"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={resetMonth}
              className="px-3 py-1.5 rounded-xl text-[13px] font-medium hover:bg-[var(--hover-bg)] transition-colors"
              style={{ color: "var(--text-secondary)" }}
            >
              今天
            </button>
            <button
              onClick={nextMonth}
              className="p-2 rounded-xl hover:bg-[var(--hover-bg)] transition-colors"
              style={{ color: "var(--text-secondary)" }}
              aria-label="下個月"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            {/* Calendar 新增任務 CTA — 開 TaskForm（已選日期預填 dueDate；未選 = 今日） */}
            <button
              type="button"
              onClick={onOpenTaskForm}
              className="p-2 rounded-xl hover:bg-[var(--hover-bg)] transition-colors"
              style={{ color: "var(--brand)" }}
              aria-label="新增任務"
              title="新增任務"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 方案 A 圖例 + 方案 B 一鍵隱藏重複 */}
        <CalendarRecurringToolbar
          hideRecurring={hideRecurring}
          onToggleHideRecurring={onToggleHideRecurring}
        />

        {/* Weekday headers */}
        <div className="grid grid-cols-7 mb-2">
          {["日", "一", "二", "三", "四", "五", "六"].map((d, i) => (
            <div
              key={d}
              className="text-center text-[12px] font-medium py-2"
              style={{ color: (i === 0 || i === 6) ? "var(--status-danger)" : "var(--text-tertiary)" }}
            >
              {d}
            </div>
          ))}
        </div>

        {/* Calendar cells */}
        <div
          className="grid grid-cols-7 gap-px"
          style={{
            background: "var(--border)",
            gridTemplateRows: `repeat(${Math.max(5, Math.ceil(days.length / 7))}, 56px)`,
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
            const externalCount = hasExternalCalendars
              ? externalDateCountMap[dateStr] ?? 0
              : 0;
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
                  minHeight: 56,
                }}
                onClick={() => onSelectDate(dateStr)}
              >
                <div className="flex flex-row items-center justify-between px-1 pt-0.5">
                  <span
                    className="w-5 h-5 flex items-center justify-center rounded-full text-[11px]"
                    style={
                      isToday_
                        ? { background: "var(--brand)", color: "var(--brand-foreground)", fontWeight: 600 }
                        : isCurrentMonth
                        ? {
                            color: (isWeekend || isFullHoliday) ? "var(--status-danger)" : "var(--text-primary)",
                            fontWeight: isFullHoliday ? 600 : 500,
                          }
                        : { color: "var(--text-tertiary)" }
                    }
                  >
                    {format(day, "d")}
                  </span>
                  {/* 外部日曆衝突指示(§26 邊界 1.1)— 右上角灰色小圓點 + tooltip */}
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

                {/* 底部：節日精簡標籤 */}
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
      </div>

      {/* 中欄：任務列表 */}
      <div className="flex-1 min-w-0 flex flex-col min-h-0 overflow-hidden" style={{ background: "var(--surface)" }}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 flex-shrink-0">
          {dateObj ? (
            <div className="flex flex-col gap-1 min-w-0">
              <h2 className="text-[15px] font-semibold flex items-center" style={{ color: "var(--text-primary)" }}>
                {format(dateObj, "M 月 d 日", { locale: zhTW })}
                {isToday(dateObj) && (
                  <span className="ml-2 text-[12px] font-normal" style={{ color: "var(--brand)" }}>今天</span>
                )}
                <span className="ml-2 text-[12px]" style={{ color: "var(--text-tertiary)" }}>
                  {selectedDateTasks.length} 項任務
                </span>
                {hiddenRecurringCount > 0 && (
                  <button
                    type="button"
                    onClick={onToggleHideRecurring}
                    className="ml-2 px-1.5 py-0.5 rounded-md text-[11px] font-medium transition-colors"
                    style={{ background: "var(--surface-muted)", color: "var(--text-secondary)" }}
                    title="點擊顯示全部重複與跨日任務"
                  >
                    已隱藏 {hiddenRecurringCount} 項彈性
                  </button>
                )}
              </h2>
              {selectedDate && externalDateTitleMap[selectedDate]?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-0.5">
                  {externalDateTitleMap[selectedDate].map((h, idx) => {
                    const isFull = !h.startsWith("◇");
                    const name = cleanHolidayName(h);
                    return (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium"
                        style={
                          isFull
                            ? {
                                background: "color-mix(in srgb, var(--status-danger) 12%, transparent)",
                                color: "var(--status-danger)",
                                border: "1px solid color-mix(in srgb, var(--status-danger) 25%, transparent)",
                              }
                            : {
                                background: "var(--surface-muted)",
                                color: "var(--text-secondary)",
                                border: "1px solid var(--border)",
                              }
                        }
                      >
                        <span>{isFull ? "🇹🇼" : "📌"}</span>
                        <span>{name}</span>
                        <span className="text-[11px] opacity-80 font-normal">
                          {isFull ? "法定放假" : "節日"}
                        </span>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <h2 className="text-[15px] font-semibold" style={{ color: "var(--text-primary)" }}>
              選擇一個日期
            </h2>
          )}
          {selectedDate && (
            <button
              onClick={() => onSelectDate(null)}
              className="p-1.5 rounded-lg hover:bg-[var(--hover-bg)] transition-colors"
              style={{ color: "var(--text-tertiary)" }}
              aria-label="關閉任務列"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick add */}
        {selectedDate && (
          <form onSubmit={handleQuickAddSubmit} className="flex items-center gap-2 px-5 mb-3 flex-shrink-0">
            <input
              ref={quickAddInputRef}
              type="text"
              value={quickAddTitle}
              onChange={(e) => setQuickAddTitle(e.target.value)}
              placeholder="新增任務…"
              className="input flex-1"
              style={{ fontSize: 16, padding: "10px 14px" }}
              aria-label="新增任務"
            />
            <Button type="submit" size="icon-sm" aria-label="新增" icon={<Plus className="w-4 h-4" />} />
          </form>
        )}

        {/* Task list */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-6">
          {!selectedDate ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2">
              <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: "var(--surface-muted)" }}>
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ color: "var(--text-tertiary)" }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <p className="text-[13px]" style={{ color: "var(--text-tertiary)" }}>
                點選日期查看任務
              </p>
            </div>
          ) : selectedDateTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2">
              <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: "var(--surface-muted)" }}>
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ color: "var(--text-tertiary)" }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <p className="text-[13px]" style={{ color: "var(--text-tertiary)" }}>
                這天沒有任務
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {hardTodo.map((task) => (
                <SwipeableTaskCard key={task.id} taskId={task.id} hideComplete onDelete={onDelete}>
                  <CalendarTaskItem
                    task={task}
                    isSelected={selectedTask?.id === task.id}
                    onClick={() => { onSelectTaskId(task.id); onSelectTask(task.id); }}
                    onToggleStatus={() => onToggleStatus(task.id)}
                    onDelete={() => onDelete(task.id)}
                  />
                </SwipeableTaskCard>
              ))}
              {flexibleTodo.length > 0 && (
                <div
                  className={hardTodo.length > 0 ? "pt-2.5 mt-1 border-t border-dashed space-y-2" : "space-y-2"}
                  style={{ borderColor: "var(--border)" }}
                >
                  {hardTodo.length > 0 && (
                    <p className="text-[11px] font-medium px-0.5" style={{ color: "var(--text-tertiary)" }}>
                      重複與方案進行中 ({flexibleTodo.length})
                    </p>
                  )}
                  {flexibleTodo.map((task) => (
                    <SwipeableTaskCard key={task.id} taskId={task.id} hideComplete onDelete={onDelete}>
                      <CalendarTaskItem
                        task={task}
                        isSelected={selectedTask?.id === task.id}
                        onClick={() => { onSelectTaskId(task.id); onSelectTask(task.id); }}
                        onToggleStatus={() => onToggleStatus(task.id)}
                        onDelete={() => onDelete(task.id)}
                      />
                    </SwipeableTaskCard>
                  ))}
                </div>
              )}
              {done.length > 0 && (
                <div className={todo.length > 0 ? "pt-2 border-t border-dashed" : ""} style={{ borderColor: "var(--border)" }}>
                  <button
                    type="button"
                    onClick={() => setDoneExpanded((prev) => ({ ...prev, [selectedDate!]: !prev[selectedDate!] }))}
                    className="flex items-center gap-1 text-[11px] font-medium transition-colors hover:opacity-80"
                    style={{ color: "var(--text-tertiary)" }}
                  >
                    {doneExpanded[selectedDate!] ? (
                      <ChevronDown className="w-3 h-3" />
                    ) : (
                      <ChevronRightSm className="w-3 h-3" />
                    )}
                    <span>已完成 ({done.length})</span>
                  </button>
                  {doneExpanded[selectedDate!] && (
                    <div className="mt-2 space-y-2">
                      {done.map((task) => (
                        <SwipeableTaskCard key={task.id} taskId={task.id} hideComplete onDelete={onDelete}>
                          <CalendarTaskItem
                            task={task}
                            isSelected={selectedTask?.id === task.id}
                            onClick={() => onSelectTaskId(task.id)}
                            onToggleStatus={() => onToggleStatus(task.id)}
                            onDelete={() => onDelete(task.id)}
                          />
                        </SwipeableTaskCard>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 右欄：任務詳情面板 */}
      {selectedTask && (
        <div className="w-[480px] flex-shrink-0 border-l overflow-hidden" style={{ borderColor: "var(--border)", background: "var(--surface)" }}>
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

// ─── Mobile Bottom Sheet（從原 CalendarTaskSheet 拆分）───────
function CalendarTaskSheetMobile({
  selectedDate,
  onClose,
  tasks,
  selectedTaskId,
  onSelectTaskId,
  onQuickAdd,
  externalDateTitleMap,
  hideRecurring,
  onToggleHideRecurring,
}: {
  selectedDate: string | null;
  onClose: () => void;
  tasks: Task[];
  selectedTaskId: string | null;
  onSelectTaskId: (id: string) => void;
  onQuickAdd: (dateStr: string, title: string) => void;
  externalDateTitleMap?: Record<string, string[]>;
  hideRecurring: boolean;
  onToggleHideRecurring: () => void;
}) {
  // Bug 2 fix：從 ID 派生出 selectedTask（避免 snapshot 過時）；tasks 由外部傳入避免重複計算
  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [selectedTaskId, tasks]
  );
  const { completeTask, deleteTask } = useApp();
  const [quickAddTitle, setQuickAddTitle] = useState("");
  const [doneExpanded, setDoneExpanded] = useState<Record<string, boolean>>({});
  const [isOpen, setIsOpen] = useState(false);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<HTMLDivElement | null>(null);
  const quickAddInputRef = useRef<HTMLInputElement | null>(null);

  const { level, toggleExpand, heightRatio, dragOffset, isDragging } = useBottomSheet({
    handleRef,
    sheetRef,
    defaultRatio: 0.7,
    expandedRatio: 0.95,
  });

  useEffect(() => {
    if (level !== "closed") {
      requestAnimationFrame(() => setIsOpen(true));
    } else {
      setIsOpen(false);
    }
  }, [level]);

  const rawSelectedDateTasks = useMemo(() => {
    if (!selectedDate) return [];
    return tasks.filter((t) => {
      if (t.isArchived) return false;
      const start = t.startDate;
      const end = t.dueDate;
      if (start && end) return selectedDate >= start && selectedDate <= end;
      if (!start && end) return selectedDate === end;
      if (start && !end) return selectedDate === start;
      return false;
    });
  }, [tasks, selectedDate]);

  const hiddenRecurringCount = useMemo(
    () => (hideRecurring && selectedDate ? rawSelectedDateTasks.filter((t) => isFlexibleOnDate(t, selectedDate)).length : 0),
    [hideRecurring, selectedDate, rawSelectedDateTasks]
  );

  const selectedDateTasks = useMemo(
    () => (hideRecurring && selectedDate ? rawSelectedDateTasks.filter((t) => !isFlexibleOnDate(t, selectedDate)) : rawSelectedDateTasks),
    [hideRecurring, selectedDate, rawSelectedDateTasks]
  );

  useEffect(() => {
    setQuickAddTitle("");
  }, [selectedDate]);

  const holidays = useMemo(() => {
    if (!selectedDate || !externalDateTitleMap) return [];
    return externalDateTitleMap[selectedDate] || [];
  }, [selectedDate, externalDateTitleMap]);

  if (!selectedDate) return null;

  const todo = selectedDateTasks.filter((t) => t.status !== "done");
  const { hard: hardTodo, flexible: flexibleTodo } = partitionAndSortDayTasks(todo, selectedDate);
  const done = selectedDateTasks.filter((t) => t.status === "done");
  const isDoneOpen = !!doneExpanded[selectedDate];
  const dateObj = parseISO(selectedDate);

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickAddTitle.trim()) {
      onQuickAdd(selectedDate, quickAddTitle);
      setQuickAddTitle("");
    }
  };

  const translateY = level === "expanded" ? dragOffset : dragOffset > 0 ? dragOffset : 0;
  const transitionStyle = isDragging ? "none" : "transform 0.3s cubic-bezier(0.32, 0.72, 0, 1)";

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-40"
        style={{
          background: "rgba(15, 23, 42, 0)",
          backdropFilter: isOpen ? "blur(2px)" : "blur(0px)",
          WebkitBackdropFilter: isOpen ? "blur(2px)" : "blur(0px)",
          opacity: isOpen ? 1 : 0,
          pointerEvents: isOpen ? "auto" : "none",
          transition: "background 0.3s ease-out, backdrop-filter 0.3s ease-out, opacity 0.3s ease-out",
        }}
      />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${format(dateObj, "M 月 d 日", { locale: zhTW })}的任務`}
        className="fixed left-0 right-0 bottom-0 z-50 flex flex-col"
        style={{
          background: "var(--surface)",
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          height: `${heightRatio * 100}vh`,
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
          transform: `translateY(${translateY}px)`,
          transition: transitionStyle,
          willChange: "transform",
          boxShadow: "0 -10px 40px rgba(0, 0, 0, 0.08)",
        }}
      >
        <div ref={handleRef} className="flex justify-center pt-3 pb-2 cursor-grab active:cursor-grabbing touch-none" aria-hidden="true">
          <div className="w-10 h-1 rounded-full" style={{ background: "var(--border)" }} />
        </div>
        <div className="flex items-center justify-between px-4 pb-2 flex-shrink-0">
          <div className="min-w-0">
            <h2 className="text-[16px] font-bold flex items-center" style={{ color: "var(--text-primary)" }}>
              {format(dateObj, "M 月 d 日", { locale: zhTW })}
              {isToday(dateObj) && <span className="ml-2 text-[12px] font-normal" style={{ color: "var(--brand)" }}>今天</span>}
              <span className="ml-2 text-[12px]" style={{ color: "var(--text-tertiary)" }}>{selectedDateTasks.length} 項任務</span>
              {hiddenRecurringCount > 0 && (
                <button
                  type="button"
                  onClick={onToggleHideRecurring}
                  className="ml-2 px-1.5 py-0.5 rounded-md text-[11px] font-medium transition-colors"
                  style={{ background: "var(--surface-muted)", color: "var(--text-secondary)" }}
                  title="點擊顯示全部重複與跨日任務"
                >
                  已隱藏 {hiddenRecurringCount} 項彈性
                </button>
              )}
            </h2>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggleExpand}
              className="p-1.5 rounded-lg hover:bg-[var(--hover-bg)] transition-colors"
              style={{ color: "var(--text-tertiary)" }}
              aria-label={level === "expanded" ? "收起" : "全螢幕展開"}
            >
              {level === "expanded" ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-[var(--hover-bg)] transition-colors" style={{ color: "var(--text-tertiary)" }} aria-label="關閉">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 節日橫幅展示（方案 A：清楚標示節日全名與放假屬性） */}
        {holidays.length > 0 && (
          <div className="px-4 pb-3 flex flex-wrap gap-1.5 flex-shrink-0">
            {holidays.map((h, i) => {
              const isFull = !h.startsWith("◇");
              const name = cleanHolidayName(h);
              return (
                <div
                  key={i}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12px] font-medium"
                  style={
                    isFull
                      ? {
                          background: "color-mix(in srgb, var(--status-danger) 12%, transparent)",
                          color: "var(--status-danger)",
                          border: "1px solid color-mix(in srgb, var(--status-danger) 25%, transparent)",
                        }
                      : {
                          background: "var(--surface-muted)",
                          color: "var(--text-secondary)",
                          border: "1px solid var(--border)",
                        }
                  }
                >
                  <span className="text-xs">{isFull ? "🇹🇼" : "📌"}</span>
                  <span className="font-semibold">{name}</span>
                  <span
                    className="text-[11px] px-1.5 py-0.5 rounded font-medium"
                    style={{
                      background: isFull
                        ? "color-mix(in srgb, var(--status-danger) 18%, transparent)"
                        : "var(--border)",
                    }}
                  >
                    {isFull ? "法定放假" : "紀念日/節慶"}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <form onSubmit={handleQuickAddSubmit} className="flex items-center gap-2 px-4 mb-3 flex-shrink-0">
          <input
            ref={quickAddInputRef}
            type="text"
            value={quickAddTitle}
            onChange={(e) => setQuickAddTitle(e.target.value)}
            placeholder="新增任務…"
            className="input flex-1"
            style={{ fontSize: 16, padding: "10px 14px" }}
            aria-label="新增任務"
          />
          <Button type="submit" size="icon-sm" aria-label="新增" icon={<Plus className="w-4 h-4" />} />
        </form>
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pb-8">
          {selectedDateTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 gap-3">
              <TodayIllustration className="w-20 h-20 opacity-60" />
              <p className="text-[13px]" style={{ color: "var(--text-tertiary)" }}>
                {holidays.length > 0
                  ? `${cleanHolidayName(holidays[0])}，今天沒有排定任務`
                  : "這天沒有任務"}
              </p>
            </div>
          ) : (
            <div className="space-y-2 pb-2">
              {hardTodo.map((task) => (
                <SwipeableTaskCard key={task.id} taskId={task.id} hideComplete onDelete={(id) => deleteTask(id)}>
                  <CalendarTaskItem
                    task={task}
                    isSelected={selectedTask?.id === task.id}
                    onClick={() => { onSelectTaskId(task.id); onClose(); }}
                    onToggleStatus={() => completeTask(task.id)}
                    onDelete={() => deleteTask(task.id)}
                  />
                </SwipeableTaskCard>
              ))}
              {flexibleTodo.length > 0 && (
                <div
                  className={hardTodo.length > 0 ? "pt-2.5 mt-1 border-t border-dashed space-y-2" : "space-y-2"}
                  style={{ borderColor: "var(--border)" }}
                >
                  {hardTodo.length > 0 && (
                    <p className="text-[11px] font-medium px-0.5" style={{ color: "var(--text-tertiary)" }}>
                      重複與方案進行中 ({flexibleTodo.length})
                    </p>
                  )}
                  {flexibleTodo.map((task) => (
                    <SwipeableTaskCard key={task.id} taskId={task.id} hideComplete onDelete={(id) => deleteTask(id)}>
                      <CalendarTaskItem
                        task={task}
                        isSelected={selectedTask?.id === task.id}
                        onClick={() => { onSelectTaskId(task.id); onClose(); }}
                        onToggleStatus={() => completeTask(task.id)}
                        onDelete={() => deleteTask(task.id)}
                      />
                    </SwipeableTaskCard>
                  ))}
                </div>
              )}
              {done.length > 0 && (
                <div className={todo.length > 0 ? "pt-2 border-t border-dashed" : ""} style={{ borderColor: "var(--border)" }}>
                  <button
                    type="button"
                    onClick={() => setDoneExpanded((prev) => ({ ...prev, [selectedDate]: !prev[selectedDate] }))}
                    className="flex items-center gap-1 text-[11px] font-medium transition-colors hover:opacity-80"
                    style={{ color: "var(--text-tertiary)" }}
                  >
                    {isDoneOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRightSm className="w-3 h-3" />}
                    <span>已完成 ({done.length})</span>
                  </button>
                  {isDoneOpen && (
                    <div className="mt-2 space-y-2">
                      {done.map((task) => (
                        <SwipeableTaskCard key={task.id} taskId={task.id} hideComplete onDelete={(id) => deleteTask(id)}>
                          <CalendarTaskItem
                            task={task}
                            isSelected={selectedTask?.id === task.id}
                            onClick={() => { onSelectTaskId(task.id); onClose(); }}
                            onToggleStatus={() => completeTask(task.id)}
                            onDelete={() => deleteTask(task.id)}
                          />
                        </SwipeableTaskCard>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// ─── 共用工具函式 ──────────────────────────────────────
function getPriorityColor(priority: string): string {
  switch (priority) {
    case "do-now": return "#D70015";
    case "schedule": return "#F97316";
    case "delegate": return "#EAB308";
    default: return "#9CA3AF";
  }
}

// 日曆任務卡片 - 可點擊打開詳情
export function CalendarTaskItem({
  task,
  isSelected,
  onClick,
  onToggleStatus,
  onDelete,
}: {
  task: Task;
  isSelected: boolean;
  onClick: () => void;
  onToggleStatus: () => void;
  onDelete?: () => void;
}) {
  const isDone = task.status === "done";
  const priorityColor = getPriorityColor(task.priority);

  return (
    <div
      onClick={onClick}
      className={`
        group relative flex items-start gap-3 px-4 py-3 rounded-xl cursor-pointer
        transition-all duration-150 select-none
        ${isSelected ? "shadow-sm" : "hover:shadow-sm"}
      `}
      style={{
        background: isSelected ? "var(--brand-tint)" : "var(--surface-muted)",
      }}
    >
      <button
        onClick={(e) => { e.stopPropagation(); onToggleStatus(); }}
        className="flex-shrink-0 mt-0.5 transition-transform duration-200 hover:scale-110 active:scale-90"
        aria-label={isDone ? "標記未完成" : "標記完成"}
      >
        {isDone ? (
          <div className="w-[18px] h-[18px] rounded-full" style={{ background: "var(--status-success)" }} />
        ) : (
          <div className="w-[18px] h-[18px] rounded-full border-2" style={{ borderColor: "var(--border-hover)" }} />
        )}
      </button>
      <div className="flex-1 min-w-0">
        <p
          className={`text-[14px] font-medium truncate ${isDone ? "line-through" : ""}`}
          style={isDone ? { color: "var(--text-tertiary)" } : { color: "var(--text-primary)" }}
        >
          {task.title}
        </p>
        <div className="flex flex-wrap items-center gap-3 mt-1.5">
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full" style={{ background: priorityColor }} />
            <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
              {task.priority === "do-now" ? "速辦" : task.priority === "schedule" ? "排程" : task.priority === "delegate" ? "轉交" : "暫緩"}
            </span>
          </div>
          <SourcePlanBadge sourcePlan={task.sourcePlan} compact />
          {task.dueTime && (
            <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
              {task.dueTime}
            </span>
          )}
          {task.subTasks && task.subTasks.length > 0 && (
            <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
              {task.subTasks.filter(s => s.status === "done").length}/{task.subTasks.length}
            </span>
          )}
        </div>
      </div>
      {/* 桌面 hover 刪除入口 — 對齊 TaskListItem L222-232 / QuadrantRadarView L188-203 pattern;mobile 仍走 swipe */}
      {onDelete && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            haptic("medium");
            onDelete();
          }}
          className="flex-shrink-0 -mr-2 p-1 rounded-lg opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-red-50 transition-all duration-150 active:scale-90"
          style={{ color: "var(--text-tertiary)" }}
          aria-label="刪除任務"
          title="刪除"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
      <div className="flex-shrink-0 mt-1" style={{ color: "var(--text-tertiary)" }}>
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </div>
    </div>
  );
}

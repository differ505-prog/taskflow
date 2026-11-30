"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { format, isToday, parseISO } from "date-fns";
import { zhTW } from "date-fns/locale";
import { Button } from "@/components/ui/Button";
import { Maximize2, Minimize2, Plus, X, ChevronDown, ChevronRight as ChevronRightSm } from "lucide-react";
import type { Task } from "@/lib/types";
import { cleanHolidayName } from "@/lib/icsImport";
import { isFlexibleOnDate, partitionAndSortDayTasks } from "@/lib/smartReschedule";
import { useBottomSheet } from "@/hooks/useBottomSheet";
import { TodayIllustration } from "@/illustrations/EmptyStateIllustrations";
import { SwipeableTaskCard } from "@/components/SwipeableTaskCard";
import { CalendarTaskItem } from "./CalendarTaskItem";

export interface CalendarTaskSheetMobileProps {
  selectedDate: string | null;
  onClose: () => void;
  tasks: Task[];
  selectedTaskId: string | null;
  onSelectTaskId: (id: string) => void;
  onQuickAdd: (dateStr: string, title: string) => void;
  onToggleStatus: (id: string) => void;
  onDelete: (id: string) => void;
  externalDateTitleMap?: Record<string, string[]>;
  hideRecurring: boolean;
  onToggleHideRecurring: () => void;
}

/**
 * CalendarTaskSheetMobile — Mobile bottom sheet（選取日期後的任務清單）
 */
export function CalendarTaskSheetMobile({
  selectedDate,
  onClose,
  tasks,
  selectedTaskId,
  onSelectTaskId,
  onQuickAdd,
  onToggleStatus,
  onDelete,
  externalDateTitleMap,
  hideRecurring,
  onToggleHideRecurring,
}: CalendarTaskSheetMobileProps) {
  // Bug 2 fix：從 ID 派生出 selectedTask（避免 snapshot 過時）；tasks 由外部傳入避免重複計算
  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [selectedTaskId, tasks],
  );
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
    () =>
      hideRecurring && selectedDate
        ? rawSelectedDateTasks.filter((t) => isFlexibleOnDate(t, selectedDate)).length
        : 0,
    [hideRecurring, selectedDate, rawSelectedDateTasks],
  );

  const selectedDateTasks = useMemo(
    () =>
      hideRecurring && selectedDate
        ? rawSelectedDateTasks.filter((t) => !isFlexibleOnDate(t, selectedDate))
        : rawSelectedDateTasks,
    [hideRecurring, selectedDate, rawSelectedDateTasks],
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
  const { hard: hardTodo, flexible: flexibleTodo } = partitionAndSortDayTasks(
    todo,
    selectedDate,
  );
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
  const transitionStyle = isDragging
    ? "none"
    : "transform 0.3s cubic-bezier(0.32, 0.72, 0, 1)";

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
          transition:
            "background 0.3s ease-out, backdrop-filter 0.3s ease-out, opacity 0.3s ease-out",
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
        <div
          ref={handleRef}
          className="flex justify-center pt-3 pb-2 cursor-grab active:cursor-grabbing touch-none"
          aria-hidden="true"
        >
          <div className="w-10 h-1 rounded-full" style={{ background: "var(--border)" }} />
        </div>
        <div className="flex items-center justify-between px-4 pb-2 flex-shrink-0">
          <div className="min-w-0">
            <h2
              className="text-[16px] font-bold flex items-center"
              style={{ color: "var(--text-primary)" }}
            >
              {format(dateObj, "M 月 d 日", { locale: zhTW })}
              {isToday(dateObj) && (
                <span className="ml-2 text-[12px] font-normal" style={{ color: "var(--brand)" }}>
                  今天
                </span>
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
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggleExpand}
              className="p-1.5 rounded-lg hover:bg-[var(--hover-bg)] transition-colors"
              style={{ color: "var(--text-tertiary)" }}
              aria-label={level === "expanded" ? "收起" : "全螢幕展開"}
            >
              {level === "expanded" ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-[var(--hover-bg)] transition-colors"
              style={{ color: "var(--text-tertiary)" }}
              aria-label="關閉"
            >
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
                          background:
                            "color-mix(in srgb, var(--status-danger) 12%, transparent)",
                          color: "var(--status-danger)",
                          border:
                            "1px solid color-mix(in srgb, var(--status-danger) 25%, transparent)",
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

        <form
          onSubmit={handleQuickAddSubmit}
          className="flex items-center gap-2 px-4 mb-3 flex-shrink-0"
        >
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
          <Button
            type="submit"
            size="icon-sm"
            aria-label="新增"
            icon={<Plus className="w-4 h-4" />}
          />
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
                <SwipeableTaskCard
                  key={task.id}
                  taskId={task.id}
                  hideComplete
                  onDelete={(id) => onDelete(id)}
                >
                  <CalendarTaskItem
                    task={task}
                    isSelected={selectedTask?.id === task.id}
                    onClick={() => {
                      onSelectTaskId(task.id);
                      onClose();
                    }}
                    onToggleStatus={() => onToggleStatus(task.id)}
                    onDelete={() => onDelete(task.id)}
                  />
                </SwipeableTaskCard>
              ))}
              {flexibleTodo.length > 0 && (
                <div
                  className={
                    hardTodo.length > 0
                      ? "pt-2.5 mt-1 border-t border-dashed space-y-2"
                      : "space-y-2"
                  }
                  style={{ borderColor: "var(--border)" }}
                >
                  {hardTodo.length > 0 && (
                    <p
                      className="text-[11px] font-medium px-0.5"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      重複與方案進行中 ({flexibleTodo.length})
                    </p>
                  )}
                  {flexibleTodo.map((task) => (
                    <SwipeableTaskCard
                      key={task.id}
                      taskId={task.id}
                      hideComplete
                      onDelete={(id) => onDelete(id)}
                    >
                      <CalendarTaskItem
                        task={task}
                        isSelected={selectedTask?.id === task.id}
                        onClick={() => {
                          onSelectTaskId(task.id);
                          onClose();
                        }}
                        onToggleStatus={() => onToggleStatus(task.id)}
                        onDelete={() => onDelete(task.id)}
                      />
                    </SwipeableTaskCard>
                  ))}
                </div>
              )}
              {done.length > 0 && (
                <div
                  className={todo.length > 0 ? "pt-2 border-t border-dashed" : ""}
                  style={{ borderColor: "var(--border)" }}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setDoneExpanded((prev) => ({
                        ...prev,
                        [selectedDate]: !prev[selectedDate],
                      }))
                    }
                    className="flex items-center gap-1 text-[11px] font-medium transition-colors hover:opacity-80"
                    style={{ color: "var(--text-tertiary)" }}
                  >
                    {isDoneOpen ? (
                      <ChevronDown className="w-3 h-3" />
                    ) : (
                      <ChevronRightSm className="w-3 h-3" />
                    )}
                    <span>已完成 ({done.length})</span>
                  </button>
                  {isDoneOpen && (
                    <div className="mt-2 space-y-2">
                      {done.map((task) => (
                        <SwipeableTaskCard
                          key={task.id}
                          taskId={task.id}
                          hideComplete
                          onDelete={(id) => onDelete(id)}
                        >
                          <CalendarTaskItem
                            task={task}
                            isSelected={selectedTask?.id === task.id}
                            onClick={() => {
                              onSelectTaskId(task.id);
                              onClose();
                            }}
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
    </>
  );
}

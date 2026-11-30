"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { format, isToday, parseISO } from "date-fns";
import { zhTW } from "date-fns/locale";
import { Button } from "@/components/ui/Button";
import { Plus, X, ChevronDown, ChevronRight as ChevronRightSm } from "lucide-react";
import type { Task } from "@/lib/types";
import { cleanHolidayName } from "@/lib/icsImport";
import { isFlexibleOnDate, partitionAndSortDayTasks } from "@/lib/smartReschedule";
import { SwipeableTaskCard } from "@/components/SwipeableTaskCard";
import { CalendarTaskItem } from "./CalendarTaskItem";

export interface CalendarDayTaskListProps {
  selectedDate: string | null;
  tasks: Task[];
  selectedTaskId: string | null;
  hideRecurring: boolean;
  onSelectTaskId: (id: string | null) => void;
  onSelectTask: (id: string) => void;
  onToggleStatus: (id: string) => void;
  onDelete: (id: string) => void;
  onQuickAdd: (dateStr: string, title: string) => void;
  onToggleHideRecurring: () => void;
  /** 外部日曆節日標題 map */
  externalDateTitleMap: Record<string, string[]>;
  /** 取得某日任務 */
  getTasksForDay: (d: Date) => Task[];
}

/**
 * CalendarDayTaskList — 中欄任務列表（desktop）
 */
export function CalendarDayTaskList({
  selectedDate,
  tasks,
  selectedTaskId,
  hideRecurring,
  onSelectTaskId,
  onSelectTask,
  onToggleStatus,
  onDelete,
  onQuickAdd,
  onToggleHideRecurring,
  externalDateTitleMap,
  getTasksForDay,
}: CalendarDayTaskListProps) {
  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [selectedTaskId, tasks],
  );

  const rawSelectedDateTasks = useMemo(() => {
    if (!selectedDate) return [];
    return getTasksForDay(parseISO(selectedDate));
  }, [selectedDate, getTasksForDay]);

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

  const todo = selectedDateTasks.filter((t) => t.status !== "done");
  const { hard: hardTodo, flexible: flexibleTodo } = useMemo(
    () =>
      selectedDate
        ? partitionAndSortDayTasks(todo, selectedDate)
        : { hard: [], flexible: [] },
    [todo, selectedDate],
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
    <div
      className="flex-1 min-w-0 flex flex-col min-h-0 overflow-hidden"
      style={{ background: "var(--surface)" }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3 flex-shrink-0">
        {dateObj ? (
          <div className="flex flex-col gap-1 min-w-0">
            <h2
              className="text-[15px] font-semibold flex items-center"
              style={{ color: "var(--text-primary)" }}
            >
              {format(dateObj, "M 月 d 日", { locale: zhTW })}
              {isToday(dateObj) && (
                <span
                  className="ml-2 text-[12px] font-normal"
                  style={{ color: "var(--brand)" }}
                >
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
                  style={{
                    background: "var(--surface-muted)",
                    color: "var(--text-secondary)",
                  }}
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
            onClick={() => onSelectTaskId(null)}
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
        <form
          onSubmit={handleQuickAddSubmit}
          className="flex items-center gap-2 px-5 mb-3 flex-shrink-0"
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
      )}

      {/* Task list */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-6">
        {!selectedDate ? (
          <div className="flex flex-col items-center justify-center py-12 gap-2">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center"
              style={{ background: "var(--surface-muted)" }}
            >
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                style={{ color: "var(--text-tertiary)" }}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
            <p className="text-[13px]" style={{ color: "var(--text-tertiary)" }}>
              點選日期查看任務
            </p>
          </div>
        ) : selectedDateTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-2">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center"
              style={{ background: "var(--surface-muted)" }}
            >
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                style={{ color: "var(--text-tertiary)" }}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
            </div>
            <p className="text-[13px]" style={{ color: "var(--text-tertiary)" }}>
              這天沒有任務
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {hardTodo.map((task) => (
              <SwipeableTaskCard
                key={task.id}
                taskId={task.id}
                hideComplete
                onDelete={onDelete}
              >
                <CalendarTaskItem
                  task={task}
                  isSelected={selectedTask?.id === task.id}
                  onClick={() => {
                    onSelectTaskId(task.id);
                    onSelectTask(task.id);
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
                    onDelete={onDelete}
                  >
                    <CalendarTaskItem
                      task={task}
                      isSelected={selectedTask?.id === task.id}
                      onClick={() => {
                        onSelectTaskId(task.id);
                        onSelectTask(task.id);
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
                      [selectedDate!]: !prev[selectedDate!],
                    }))
                  }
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
                      <SwipeableTaskCard
                        key={task.id}
                        taskId={task.id}
                        hideComplete
                        onDelete={onDelete}
                      >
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
  );
}

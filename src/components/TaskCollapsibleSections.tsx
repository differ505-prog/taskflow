"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { TaskListItem } from "./TaskListItem";
import { TaskSwipeWrapper } from "./SwipeableTaskCard";
import type { Task } from "@/lib/types";

/**
 * TaskCollapsibleSections — 「已過期」與「已完成」兩個折疊區
 *
 * Step 5.3 拆解目標：把 AppShell 內這兩段重複的 <details> pattern 抽成
 * props-driven 子元件，讓 AppShell 降到 < 1,500 行。
 *
 * 紅線紀律：
 * - 已過期區使用琥珀色（--status-warning），不與卡片紅色「已過期 X 小時」chip 雙重堆疊
 * - 折疊偏好由 AppShell 持久化到 localStorage（本元件只負責回呼）
 * - 已完成區不顯示番茄鐘與「加入今日」（與原行為一致）
 */
export interface TaskCollapsibleSectionsProps {
  /** 已過期任務 */
  overdueTasks: Task[];
  /** 已完成任務 */
  completedTasks: Task[];
  /** 是否顯示已完成（explicitlyShowingDone 時兩區都隱藏） */
  explicitlyShowingDone: boolean;

  selectedTaskId: string | null;
  onSelectTask: (taskId: string) => void;

  onToggleStatus: (taskId: string) => void;
  onToggleSubTask: (taskId: string, subId: string) => void;
  onUpdatePriority: (taskId: string, priority: Task["priority"]) => void;
  onUpdateTags: (taskId: string, tags: string[]) => void;
  onTogglePin: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onDecline: (taskId: string) => void;
  /** 已過期區專用：轉今日任務（共用清單唯讀時不提供） */
  onAddToToday?: (taskId: string) => void;
  addToTodayLabel?: string;

  isSharedContext: boolean;
  onHoverEnter?: (taskId: string) => void;
  onHoverLeave?: (taskId: string) => void;

  allTags: string[];

  /** 已完成折疊偏好 */
  completedExpanded: boolean;
  onCompletedExpandedChange: (open: boolean) => void;
  onToggleCompletedExpanded: () => void;
  /** 已過期折疊偏好 */
  overdueExpanded: boolean;
  onOverdueExpandedChange: (open: boolean) => void;
  onToggleOverdueExpanded: () => void;

  batch: {
    batchMode: boolean;
    batchSelectedIds?: Set<string>;
    onEnterBatchMode?: (firstSelectedId?: string) => void;
    onToggleBatchSelect?: (id: string) => void;
  };

  pomodoro: {
    pomodoroState: (taskId: string) => "idle" | "running" | "paused" | "busy-other";
    pomodoroSecondsLeft: number;
    onStartPomodoro: (taskId: string, minutes: number) => void;
    onPausePomodoro: () => void;
    onResumePomodoro: () => void;
    onStopPomodoro: () => void;
  };
}

export function TaskCollapsibleSections({
  overdueTasks,
  completedTasks,
  explicitlyShowingDone,
  selectedTaskId,
  onSelectTask,
  onToggleStatus,
  onToggleSubTask,
  onUpdatePriority,
  onUpdateTags,
  onTogglePin,
  onDelete,
  onDecline,
  onAddToToday,
  addToTodayLabel,
  isSharedContext,
  onHoverEnter,
  onHoverLeave,
  allTags,
  completedExpanded,
  onCompletedExpandedChange,
  onToggleCompletedExpanded,
  overdueExpanded,
  onOverdueExpandedChange,
  onToggleOverdueExpanded,
  batch,
  pomodoro,
}: TaskCollapsibleSectionsProps) {
  return (
    <>
      {/* T2「已過期任務」折疊區 — 頂部獨立呈現,預設展開(誠實面對債務),可折疊
          琥珀色 icon（不與卡片紅色「已過期 X 小時」chip 雙重堆疊）
          過期任務仍可勾選完成 / 刪除 / 拖曳排序 / 進詳情面板
          與「已完成」折疊區共用 <details> pattern,折疊偏好 localStorage 持久化 */}
      {!explicitlyShowingDone && overdueTasks.length > 0 && (
        <details
          className="mt-3 group/overdue"
          open={overdueExpanded}
          onToggle={(e) => {
            const isOpen = (e.currentTarget as HTMLDetailsElement).open;
            if (isOpen !== overdueExpanded) {
              onOverdueExpandedChange(isOpen);
            }
          }}
        >
          <summary
            className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer select-none transition-colors duration-150 hover:bg-black/[0.03] active:scale-[0.99] list-none [&::-webkit-details-marker]:hidden"
            style={{ color: "var(--status-warning)" }}
          >
            <div className="flex items-center gap-2">
              <ChevronRight className="w-3.5 h-3.5 transition-transform duration-200 group-open/overdue:rotate-90" style={{ color: "var(--status-warning)" }} />
              <span className="text-[12px] font-medium">
                已過期 {overdueTasks.length} 項
              </span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleOverdueExpanded();
              }}
              className="text-[11px] px-2 py-1 rounded-md transition-colors duration-150 hover:bg-[var(--hover-bg)]"
              style={{ color: "var(--status-warning)" }}
              aria-label={overdueExpanded ? "全部收起" : "全部展開"}
            >
              {overdueExpanded ? "全部收起" : "全部展開"}
            </button>
          </summary>
          <div className="flex flex-col gap-1 mt-1.5 pl-1">
            <AnimatePresence mode="popLayout">
              {overdueTasks.map((task) => (
                <motion.div key={task.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}>
                  <TaskSwipeWrapper
                    taskId={task.id}
                    isDone={task.status === "done"}
                    onComplete={() => onToggleStatus(task.id)}
                    onDelete={(id) => onDelete(id)}
                  >
                    <TaskListItem
                      task={task}
                      isSelected={task.id === selectedTaskId}
                      onClick={() => onSelectTask(task.id)}
                      onToggleStatus={onToggleStatus}
                      onToggleSubTask={onToggleSubTask}
                      onUpdatePriority={onUpdatePriority}
                      onUpdateTags={onUpdateTags}
                      onTogglePin={onTogglePin}
                      onDelete={onDelete}
                      onDecline={onDecline}
                      onAddToToday={isSharedContext ? undefined : onAddToToday}
                      addToTodayLabel={addToTodayLabel}
                      onHoverEnter={isSharedContext ? undefined : onHoverEnter}
                      onHoverLeave={isSharedContext ? undefined : onHoverLeave}
                      allTags={allTags}
                      batchMode={batch.batchMode}
                      batchSelected={!!batch.batchSelectedIds?.has(task.id)}
                      onLongPress={() => batch.onEnterBatchMode?.(task.id)}
                      onBatchToggle={() => batch.onToggleBatchSelect?.(task.id)}
                      pomodoroState={pomodoro.pomodoroState(task.id)}
                      pomodoroSecondsLeft={pomodoro.pomodoroSecondsLeft}
                      onStartPomodoro={pomodoro.onStartPomodoro}
                      onPausePomodoro={pomodoro.onPausePomodoro}
                      onResumePomodoro={pomodoro.onResumePomodoro}
                      onStopPomodoro={pomodoro.onStopPomodoro}
                    />
                  </TaskSwipeWrapper>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </details>
      )}

      {/* L6.5「已完成任務」折疊區 — 預設 collapse;點 summary 展開 */}
      {!explicitlyShowingDone && completedTasks.length > 0 && (
        <details
          className="mt-3 group/completed"
          open={completedExpanded}
          onToggle={(e) => {
            const isOpen = (e.currentTarget as HTMLDetailsElement).open;
            if (isOpen !== completedExpanded) {
              onCompletedExpandedChange(isOpen);
            }
          }}
        >
          <summary
            className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer select-none transition-colors duration-150 hover:bg-black/[0.03] active:scale-[0.99] list-none [&::-webkit-details-marker]:hidden"
            style={{ color: "var(--text-tertiary)" }}
          >
            <div className="flex items-center gap-2">
              <ChevronRight className="w-3.5 h-3.5 transition-transform duration-200 group-open/completed:rotate-90" style={{ color: "var(--text-tertiary)" }} />
              <span className="text-[12px] font-medium">
                已完成 {completedTasks.length} 項
              </span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleCompletedExpanded();
              }}
              className="text-[11px] px-2 py-1 rounded-md transition-colors duration-150 hover:bg-[var(--hover-bg)]"
              style={{ color: "var(--text-tertiary)" }}
              aria-label={completedExpanded ? "全部收起" : "全部展開"}
            >
              {completedExpanded ? "全部收起" : "全部展開"}
            </button>
          </summary>
          <div className="flex flex-col gap-1 mt-1.5 pl-1">
            <AnimatePresence mode="popLayout">
              {completedTasks.map((task) => (
                <motion.div key={task.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}>
                  <TaskSwipeWrapper
                    taskId={task.id}
                    isDone={task.status === "done"}
                    onComplete={() => onToggleStatus(task.id)}
                    onDelete={(id) => onDelete(id)}
                  >
                    <TaskListItem
                      task={task}
                      isSelected={task.id === selectedTaskId}
                      onClick={() => onSelectTask(task.id)}
                      onToggleStatus={onToggleStatus}
                      onToggleSubTask={onToggleSubTask}
                      onUpdatePriority={onUpdatePriority}
                      onUpdateTags={onUpdateTags}
                      onTogglePin={onTogglePin}
                      onDelete={onDelete}
                      onDecline={onDecline}
                      onHoverEnter={isSharedContext ? undefined : onHoverEnter}
                      onHoverLeave={isSharedContext ? undefined : onHoverLeave}
                      allTags={allTags}
                      batchMode={batch.batchMode}
                      batchSelected={!!batch.batchSelectedIds?.has(task.id)}
                      onLongPress={() => batch.onEnterBatchMode?.(task.id)}
                      onBatchToggle={() => batch.onToggleBatchSelect?.(task.id)}
                    />
                  </TaskSwipeWrapper>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </details>
      )}
    </>
  );
}

export default TaskCollapsibleSections;

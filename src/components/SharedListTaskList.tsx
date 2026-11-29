"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { TaskListItem } from "./TaskListItem";
import { TaskSwipeWrapper } from "./SwipeableTaskCard";
import type { Task } from "@/lib/types";

/**
 * SharedListTaskList — 共用清單的任務清單 + 已完成折疊區
 *
 * Step 5.3 拆解目標：把 AppShell 內「共用清單視圖」的清單渲染抽成 props-driven 子元件，
 * 讓 AppShell 從 2,027 行降到 < 1,500 行。
 *
 * 紅線紀律：
 * - 純展示 + 委派（寫入仍由 AppShell 提供的 updateSharedTask / deleteSharedTask 執行）
 * - 不改變任何共用清單寫入路徑
 * - viewer 唯讀模式仍隱藏編輯動作
 */
export interface SharedListTaskListProps {
  /** 已篩選的共用清單任務 */
  tasks: Task[];
  /** 是否顯示已完成任務 */
  explicitlyShowingDone: boolean;
  /** viewer 唯讀 */
  isReadOnlyShared: boolean;
  /** 目前選取中的任務 id */
  selectedTaskId: string | null;
  onSelectTask: (taskId: string) => void;
  /** 是否提供「加入今日」 */
  showAddToToday: boolean;
  onAddToToday?: (taskId: string) => void;
  /** 共用清單 id（寫入路徑需要） */
  sharedListId: string;
  onToggleStatus: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onArchive: (taskId: string) => void;
  onUpdatePriority: (taskId: string, priority: Task["priority"]) => void;
  onUpdateTags: (taskId: string, tags: string[]) => void;
  /** 全部標籤名稱陣列 */
  allTags: string[];
  /** 已完成折疊偏好 */
  completedExpanded: boolean;
  onCompletedExpandedChange: (open: boolean) => void;
  onToggleCompletedExpanded: () => void;
}

export function SharedListTaskList({
  tasks,
  explicitlyShowingDone,
  isReadOnlyShared,
  selectedTaskId,
  onSelectTask,
  showAddToToday,
  onAddToToday,
  sharedListId,
  onToggleStatus,
  onDelete,
  onArchive,
  onUpdatePriority,
  onUpdateTags,
  allTags,
  completedExpanded,
  onCompletedExpandedChange,
  onToggleCompletedExpanded,
}: SharedListTaskListProps) {
  const activeTasks = tasks.filter((t) => explicitlyShowingDone || t.status !== "done");
  const doneTasks = tasks.filter((t) => t.status === "done");
  const addToTodayHandler = showAddToToday ? onAddToToday : undefined;

  const renderTask = (task: Task) => {
    if (isReadOnlyShared) {
      return (
        <TaskListItem
          task={task}
          isSelected={task.id === selectedTaskId}
          onClick={() => onSelectTask(task.id)}
          onToggleStatus={() => {}}
          onAddToToday={addToTodayHandler}
        />
      );
    }
    return (
      <TaskSwipeWrapper
        taskId={task.id}
        isDone={task.status === "done"}
        onComplete={() => onToggleStatus(task.id)}
        onDelete={() => onDelete(task.id)}
        onArchive={() => onArchive(task.id)}
        onAddToToday={addToTodayHandler}
      >
        <TaskListItem
          task={task}
          isSelected={task.id === selectedTaskId}
          onClick={() => onSelectTask(task.id)}
          onToggleStatus={() => onToggleStatus(task.id)}
          onDelete={() => onDelete(task.id)}
          onAddToToday={addToTodayHandler}
          onUpdatePriority={(id, p) => onUpdatePriority(id, p)}
          onUpdateTags={(id, tags) => onUpdateTags(id, tags)}
          allTags={allTags}
        />
      </TaskSwipeWrapper>
    );
  };

  return (
    <div className="flex flex-col gap-2">
      <AnimatePresence>
        {activeTasks.map((task) => (
          <motion.div key={task.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}>
            {renderTask(task)}
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Shared List 已完成任務折疊區 */}
      {!explicitlyShowingDone && doneTasks.length > 0 && (
        <details
          className="mt-3 group/completed flex-shrink-0"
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
                已完成 {doneTasks.length} 項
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
              {doneTasks.map((task) => (
                <motion.div key={task.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}>
                  {renderTask(task)}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </details>
      )}
    </div>
  );
}

export default SharedListTaskList;

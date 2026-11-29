"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  DndContext, DragOverlay, closestCenter,
  type DragEndEvent, type DragStartEvent,
  type SensorDescriptor,
} from "@dnd-kit/core";
import {
  SortableContext, verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { TaskListItem } from "./TaskListItem";
import { SortableTaskItem } from "./SortableTaskItem";
import { TaskSwipeWrapper } from "./SwipeableTaskCard";
import type { Task } from "@/lib/types";

/**
 * PersonalTaskList — 非收集箱視圖的個人任務主清單
 *
 * Step 5.3 拆解目標：把 AppShell 內「today / next7days / list / pinned / all」等
 * 個人視圖的清單渲染抽成 props-driven 子元件，讓 AppShell 降到 < 1,500 行。
 *
 * 紅線紀律：
 * - 純展示 + 委派（寫入仍由 AppShell 提供的 routeUpdateTask 等執行）
 * - 拖曳行為（canDrag）與手機版 fallback 完全保留
 * - 已過期 / 已完成折疊區由 `TaskCollapsibleSections` 負責（避免重複）
 */
export interface PersonalTaskListProps {
  /** 主要任務清單（todayActiveTasks） */
  tasks: Task[];
  allTags: string[];

  selectedTaskId: string | null;
  onSelectTask: (taskId: string) => void;

  onToggleStatus: (taskId: string) => void;
  onToggleSubTask: (taskId: string, subId: string) => void;
  onUpdatePriority: (taskId: string, priority: Task["priority"]) => void;
  onUpdateTags: (taskId: string, tags: string[]) => void;
  onTogglePin: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onDecline: (taskId: string) => void;
  onAddToToday?: (taskId: string) => void;

  /** 共用清單上下文（唯讀時不提供 hover / 加入今日） */
  isSharedContext: boolean;
  onHoverEnter?: (taskId: string) => void;
  onHoverLeave?: (taskId: string) => void;

  /** 智慧排入單筆入口（僅收集箱使用） */
  smartScheduleLabel?: string;
  smartScheduleTitle?: string;
  onSmartSchedule?: (taskId: string) => void;

  /** 桌面版拖曳 */
  canDrag: boolean;
  sensors: SensorDescriptor<any>[];
  onDragStart: (event: DragStartEvent) => void;
  onDragEnd: (event: DragEndEvent) => void;
  activeDragTask: Task | null | undefined;

  /** 是否顯示「加入今日」 */
  showAddToToday: boolean;

  pomodoro: {
    pomodoroState: (taskId: string) => "idle" | "running" | "paused" | "busy-other";
    pomodoroSecondsLeft: number;
    onStartPomodoro: (taskId: string, minutes: number) => void;
    onPausePomodoro: () => void;
    onResumePomodoro: () => void;
    onStopPomodoro: () => void;
  };

  batch: {
    batchMode: boolean;
    batchSelectedIds?: Set<string>;
    onEnterBatchMode?: (firstSelectedId?: string) => void;
    onToggleBatchSelect?: (id: string) => void;
  };
}

export function PersonalTaskList({
  tasks,
  allTags,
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
  isSharedContext,
  onHoverEnter,
  onHoverLeave,
  smartScheduleLabel,
  smartScheduleTitle,
  onSmartSchedule,
  canDrag,
  sensors,
  onDragStart,
  onDragEnd,
  activeDragTask,
  showAddToToday,
  pomodoro,
  batch,
}: PersonalTaskListProps) {
  const addToTodayHandler = showAddToToday ? onAddToToday : undefined;

  const sharedProps = (task: Task) => ({
    task,
    isSelected: task.id === selectedTaskId,
    onClick: () => onSelectTask(task.id),
    onToggleStatus,
    onToggleSubTask,
    onUpdatePriority,
    onUpdateTags,
    onTogglePin,
    onDelete,
    onDecline,
    onHoverEnter: isSharedContext ? undefined : onHoverEnter,
    onHoverLeave: isSharedContext ? undefined : onHoverLeave,
    allTags,
    batchMode: batch.batchMode,
    batchSelected: !!batch.batchSelectedIds?.has(task.id),
    onLongPress: () => batch.onEnterBatchMode?.(task.id),
    onBatchToggle: () => batch.onToggleBatchSelect?.(task.id),
    smartScheduleLabel,
    smartScheduleTitle,
    onSmartSchedule,
    pomodoroState: pomodoro.pomodoroState(task.id),
    pomodoroSecondsLeft: pomodoro.pomodoroSecondsLeft,
    onStartPomodoro: pomodoro.onStartPomodoro,
    onPausePomodoro: pomodoro.onPausePomodoro,
    onResumePomodoro: pomodoro.onResumePomodoro,
    onStopPomodoro: pomodoro.onStopPomodoro,
  });

  return (
    <>
      {canDrag ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
        >
          <SortableContext
            items={tasks.map((t) => t.id)}
            strategy={verticalListSortingStrategy}
          >
            <AnimatePresence mode="popLayout">
              {tasks.map((task) => (
                <motion.div key={task.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}>
                  <TaskSwipeWrapper
                    taskId={task.id}
                    isDone={task.status === "done"}
                    onComplete={() => onToggleStatus(task.id)}
                    onDelete={(id) => onDelete(id)}
                    onAddToToday={addToTodayHandler}
                  >
                    <SortableTaskItem {...sharedProps(task)} />
                  </TaskSwipeWrapper>
                </motion.div>
              ))}
            </AnimatePresence>
          </SortableContext>
          <DragOverlay>
            {activeDragTask && (
              <div className="border border-neutral-200/60 dark:border-neutral-700/60 rounded-xl opacity-90 shadow-sm">
                <TaskListItem
                  task={activeDragTask}
                  isSelected={false}
                  onClick={() => {}}
                  onToggleStatus={() => {}}
                  onUpdatePriority={() => {}}
                  onUpdateTags={() => {}}
                  onDelete={() => {}}
                  allTags={allTags}
                />
              </div>
            )}
          </DragOverlay>
        </DndContext>
      ) : (
        <AnimatePresence mode="popLayout">
          {tasks.map((task) => (
            <motion.div key={task.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}>
              <TaskSwipeWrapper
                taskId={task.id}
                isDone={task.status === "done"}
                onComplete={() => onToggleStatus(task.id)}
                onDelete={(id) => onDelete(id)}
                onAddToToday={addToTodayHandler}
              >
                <TaskListItem {...sharedProps(task)} />
              </TaskSwipeWrapper>
            </motion.div>
          ))}
        </AnimatePresence>
      )}
    </>
  );
}

export default PersonalTaskList;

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
import { CalendarCheck2, ChevronRight, Sparkles } from "lucide-react";
import { TaskListItem } from "./TaskListItem";
import { SortableTaskItem } from "./SortableTaskItem";
import { TaskSwipeWrapper } from "./SwipeableTaskCard";
import { InboxSmartPicker } from "./InboxSmartPicker";
import { haptic } from "@/lib/haptics";
import type { Task } from "@/lib/types";
import type { SmartRescheduleAssignment } from "@/lib/smartReschedule";

/**
 * InboxTaskSections — 個人收集箱「尚未排期 ＋ 已排好日期」雙區分組渲染
 *
 * Step 5.3 拆解目標：把 AppShell 內這段高度重複的 JSX 抽成 props-driven 子元件，
 * 讓 AppShell 從 2,027 行降到 < 1,500 行，同時 100% 保留：
 * - partitionInboxActiveTasks 的分區語意（上：尚未排期／下：已排好日期）
 * - InboxSmartPicker 入口（撈幾件來排）
 * - 桌面版拖曳行為（DndContext + SortableContext + DragOverlay）
 * - 已排好日期區的 <details> 折疊偏好（localStorage 持久化）
 *
 * 紅線紀律：
 * - 純展示/委派型，不新建全域 Context
 * - 不改變任何任務寫入路徑（routeUpdateTask 等仍由 AppShell 提供）
 * - 不跳頁 / 不搶 Zen 焦點 / 不開全頁 Modal（§5a）
 */

/** 番茄鐘相關 props（收集箱雙區共用同一組計時器快照） */
export interface InboxPomodoroProps {
  pomodoroState: (taskId: string) => "idle" | "running" | "paused" | "busy-other";
  pomodoroSecondsLeft: number;
  onStartPomodoro: (taskId: string, minutes: number) => void;
  onPausePomodoro: () => void;
  onResumePomodoro: () => void;
  onStopPomodoro: () => void;
}

/** 批次多選 props */
export interface InboxBatchProps {
  batchMode: boolean;
  batchSelectedIds?: Set<string>;
  onEnterBatchMode?: (firstSelectedId?: string) => void;
  onToggleBatchSelect?: (id: string) => void;
}

/** 統一智能排程模式狀態與操作（與失物招領共享） */
export interface InboxSmartModeProps {
  isOpen: boolean;
  selectedIds: string[];
  assignmentById: Map<string, SmartRescheduleAssignment>;
  dailyCap: number;
  hasLostTasks: boolean;
  onToggleOpen: () => void;
  onTogglePick: (taskId: string) => void;
  onChangeDailyCap: (cap: number) => void;
  onReset: () => void;
  onConfirm: () => void;
  onClose: () => void;
  onArchiveTask: (task: Task) => void;
}

export interface InboxTaskSectionsProps {
  /** 上段：尚未排期的任務 */
  unscheduledTasks: Task[];
  /** 下段：已排好日期的任務 */
  scheduledTasks: Task[];

  /** 全部任務（供 isPinned 查找與 allTags 計算） */
  allTasks: Task[];
  /** 全部標籤名稱陣列 */
  allTags: string[];

  /** 目前選取中的任務 id */
  selectedTaskId: string | null;
  onSelectTask: (taskId: string) => void;

  /** 任務動作委派（由 AppShell 提供，維持既有寫入路徑） */
  onToggleStatus: (taskId: string) => void;
  onToggleSubTask: (taskId: string, subId: string) => void;
  onUpdatePriority: (taskId: string, priority: Task["priority"]) => void;
  onUpdateTags: (taskId: string, tags: string[]) => void;
  onTogglePin: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onDecline: (taskId: string) => void;
  onAddToToday?: (taskId: string) => void;

  /** 共用清單唯讀時不提供 hover / 加入今日 */
  isSharedContext: boolean;
  onHoverEnter?: (taskId: string) => void;
  onHoverLeave?: (taskId: string) => void;

  /** 智慧排入單筆入口 */
  smartScheduleLabel?: string;
  smartScheduleTitle?: string;
  onSmartSchedule?: (taskId: string) => void;

  /** 桌面版拖曳（canDrag = false 時退回一般清單渲染） */
  canDrag: boolean;
  sensors: SensorDescriptor<any>[];
  onDragStart: (event: DragStartEvent) => void;
  onDragEnd: (event: DragEndEvent) => void;
  /** 拖曳中的任務（DragOverlay 用的半透明卡片） */
  activeDragTask: Task | null | undefined;

  /** 原地統一智能排程模式 */
  smartMode: InboxSmartModeProps;

  /** 已排好日期折疊偏好 */
  scheduledExpanded: boolean;
  onScheduledExpandedChange: (open: boolean) => void;
  onToggleScheduledExpanded: () => void;

  /** 是否顯示「加入今日」 */
  showAddToToday: boolean;

  pomodoro: InboxPomodoroProps;
  batch: InboxBatchProps;
}

export function InboxTaskSections({
  unscheduledTasks,
  scheduledTasks,
  allTasks,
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
  smartMode,
  scheduledExpanded,
  onScheduledExpandedChange,
  onToggleScheduledExpanded,
  showAddToToday,
  pomodoro,
  batch,
}: InboxTaskSectionsProps) {
  const addToTodayHandler = showAddToToday ? onAddToToday : undefined;

  const renderItemProps = (task: Task) => ({
    task,
    isSelected: task.id === selectedTaskId,
    onClick: () => onSelectTask(task.id),
    onToggleStatus,
    onToggleSubTask,
    onUpdatePriority,
    onUpdateTags,
    onTogglePin: (id: string) => onTogglePin(id),
    onDelete,
    onDecline,
    onAddToToday: addToTodayHandler,
    onHoverEnter: isSharedContext ? undefined : onHoverEnter,
    onHoverLeave: isSharedContext ? undefined : onHoverLeave,
    allTags,
    batchMode: batch.batchMode,
    batchSelected: !!batch.batchSelectedIds?.has(task.id),
    onLongPress: () => batch.onEnterBatchMode?.(task.id),
    onBatchToggle: () => batch.onToggleBatchSelect?.(task.id),
    pomodoroState: pomodoro.pomodoroState(task.id),
    pomodoroSecondsLeft: pomodoro.pomodoroSecondsLeft,
    onStartPomodoro: pomodoro.onStartPomodoro,
    onPausePomodoro: pomodoro.onPausePomodoro,
    onResumePomodoro: pomodoro.onResumePomodoro,
    onStopPomodoro: pomodoro.onStopPomodoro,
  });

  return (
    <>
      {/* ── 上段：尚未排期（可原地切換統一智能排程模式）── */}
      {unscheduledTasks.length > 0 &&
        (smartMode.isOpen ? (
          <InboxSmartPicker
            unscheduledTasks={unscheduledTasks}
            isOpen={smartMode.isOpen}
            selectedIds={smartMode.selectedIds}
            assignmentById={smartMode.assignmentById}
            onTogglePick={smartMode.onTogglePick}
            onArchiveTask={smartMode.onArchiveTask}
            onCompleteTask={onToggleStatus}
            showEmbeddedBar={!smartMode.hasLostTasks}
            dailyCap={smartMode.dailyCap}
            onChangeDailyCap={smartMode.onChangeDailyCap}
            onReset={smartMode.onReset}
            onConfirm={smartMode.onConfirm}
            onClose={smartMode.onClose}
          />
        ) : (
          <section className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-1 pb-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Sparkles
                  className="w-3.5 h-3.5 flex-shrink-0"
                  style={{ color: "var(--text-tertiary)" }}
                  aria-hidden="true"
                />
                <span
                  className="text-[12px] font-medium"
                  style={{ color: "var(--text-secondary)" }}
                >
                  尚未排期
                </span>
                <span
                  className="text-[11px] px-1.5 py-0.5 rounded-full tabular-nums"
                  style={{
                    background: "var(--surface-muted)",
                    color: "var(--text-tertiary)",
                  }}
                >
                  {unscheduledTasks.length}
                </span>
              </div>
              {!isSharedContext && (
                <button
                  type="button"
                  onClick={() => {
                    haptic("selection");
                    smartMode.onToggleOpen();
                  }}
                  aria-expanded={smartMode.isOpen}
                  className="flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium transition-all duration-150 hover:scale-[1.02] active:scale-[0.98] min-h-[36px] sm:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
                  style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
                  title="進入統一智能排程模式，可與失物招領一起配額"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>智能排程</span>
                </button>
              )}
            </div>
            {canDrag ? (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragStart={onDragStart}
                onDragEnd={onDragEnd}
              >
                <SortableContext
                  items={unscheduledTasks.map((t) => t.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <AnimatePresence mode="popLayout">
                    {unscheduledTasks.map((task) => (
                      <motion.div key={task.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}>
                        <TaskSwipeWrapper
                          taskId={task.id}
                          isDone={task.status === "done"}
                          onComplete={() => onToggleStatus(task.id)}
                          onDelete={(id) => onDelete(id)}
                          onAddToToday={addToTodayHandler}
                        >
                          <SortableTaskItem
                            {...renderItemProps(task)}
                            smartScheduleLabel={smartScheduleLabel}
                            smartScheduleTitle={smartScheduleTitle}
                            onSmartSchedule={onSmartSchedule}
                          />
                        </TaskSwipeWrapper>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </SortableContext>
                <DragOverlay>
                  {activeDragTask && (
                    <div className="border rounded-xl opacity-90 shadow-sm" style={{ borderColor: "var(--border)" }}>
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
                {unscheduledTasks.map((task) => (
                  <motion.div key={task.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}>
                    <TaskSwipeWrapper
                      taskId={task.id}
                      isDone={task.status === "done"}
                      onComplete={() => onToggleStatus(task.id)}
                      onDelete={(id) => onDelete(id)}
                      onAddToToday={addToTodayHandler}
                    >
                      <TaskListItem
                        {...renderItemProps(task)}
                        smartScheduleLabel={smartScheduleLabel}
                        smartScheduleTitle={smartScheduleTitle}
                        onSmartSchedule={onSmartSchedule}
                      />
                    </TaskSwipeWrapper>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </section>
        ))}

      {/* ── 下段：已排好日期（折疊區）── */}
      {scheduledTasks.length > 0 && (
        <details
          className={
            unscheduledTasks.length > 0
              ? "mt-3 group/scheduled"
              : "group/scheduled"
          }
          open={scheduledExpanded}
          onToggle={(e) => {
            const isOpen = (e.currentTarget as HTMLDetailsElement).open;
            if (isOpen !== scheduledExpanded) {
              onScheduledExpandedChange(isOpen);
            }
          }}
        >
          <summary
            className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer select-none transition-colors duration-150 hover:bg-black/[0.03] active:scale-[0.99] list-none [&::-webkit-details-marker]:hidden"
            style={{ color: "var(--text-tertiary)" }}
          >
            <div className="flex items-center gap-1.5">
              <ChevronRight
                className="w-3.5 h-3.5 transition-transform duration-200 group-open/scheduled:rotate-90"
                style={{ color: "var(--text-tertiary)" }}
              />
              <CalendarCheck2
                className="w-3.5 h-3.5"
                style={{ color: "var(--text-tertiary)" }}
                aria-hidden="true"
              />
              <span className="text-[12px] font-medium">
                已排好日期 {scheduledTasks.length} 項
              </span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleScheduledExpanded();
              }}
              className="text-[11px] px-2 py-1 rounded-md transition-colors duration-150 hover:bg-[var(--hover-bg)] min-h-[36px] sm:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
              style={{ color: "var(--text-tertiary)" }}
              aria-label={scheduledExpanded ? "全部收起" : "全部展開"}
            >
              {scheduledExpanded ? "全部收起" : "全部展開"}
            </button>
          </summary>
          <div className="flex flex-col gap-1 mt-1.5 pl-1">
            <AnimatePresence mode="popLayout">
              {scheduledTasks.map((task) => (
                <motion.div key={task.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}>
                  <TaskSwipeWrapper
                    taskId={task.id}
                    isDone={task.status === "done"}
                    onComplete={() => onToggleStatus(task.id)}
                    onDelete={(id) => onDelete(id)}
                    onAddToToday={addToTodayHandler}
                  >
                    <TaskListItem {...renderItemProps(task)} />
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

export default InboxTaskSections;

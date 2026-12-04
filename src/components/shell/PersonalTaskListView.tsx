"use client";

import type { Task } from "@/lib/types";
import { EmptyState } from "@/components/EmptyState";
import { InboxTaskSections } from "@/components/InboxTaskSections";
import { PersonalTaskList } from "@/components/PersonalTaskList";
import { TaskCollapsibleSections } from "@/components/TaskCollapsibleSections";
import { BrainDumpEmptyState } from "@/components/shell/BrainDumpEmptyState";
import { TaskListToolbar } from "@/components/shell/TaskListToolbar";

export interface PersonalTaskListViewProps {
  currentView: string;
  searchQuery: string;
  activeFilterStatus?: Task["status"];
  filteredTasks: Task[];
  todayActiveTasks: Task[];
  overdueTasks: Task[];
  completedTasks: Task[];
  explicitlyShowingDone: boolean;
  isPersonalInbox: boolean;
  inboxUnscheduledTasks: Task[];
  inboxScheduledTasks: Task[];
  allTasks: Task[];
  allTags: string[];
  selectedTaskId: string | null;
  viewMode: "list" | "grid";
  quickAddInput: string;
  brainDumpRef: React.RefObject<HTMLTextAreaElement | null>;
  isInboxPickerOpen: boolean;
  smartDailyCap: number;
  inboxScheduledExpanded: boolean;
  completedExpanded: boolean;
  overdueExpanded: boolean;
  proactiveWrapping: boolean;
  showWrapUpButton: boolean;
  showAddToToday: boolean;
  canDrag: boolean;
  smartScheduleLabel?: string;
  smartScheduleTitle?: string;
  // 事件
  onStatusChange: (status?: Task["status"]) => void;
  onViewModeChange: (mode: "list" | "grid") => void;
  onWrapUp: () => void;
  onQuickAddChange: (value: string) => void;
  onQuickAddSubmit: () => void;
  onOpenForm: (status: Task["status"]) => void;
  onSelectTask: (id: string) => void;
  onToggleStatus: (id: string) => void;
  onToggleSubTask: (taskId: string, subId: string) => void;
  onUpdatePriority: (id: string, priority: Task["priority"]) => void;
  onUpdateTags: (id: string, tags: string[]) => void;
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
  onDecline: (id: string) => void;
  onAddToToday: (id: string) => void;
  onHoverEnter: (id: string) => void;
  onHoverLeave: (id: string) => void;
  onSmartSchedule: (id: string) => void;
  onToggleInboxPicker: () => void;
  onChangeDailyCap: (cap: number) => void;
  onCloseInboxPicker: () => void;
  onSmartScheduleBatch: Parameters<typeof InboxTaskSections>[0]["onSmartScheduleBatch"];
  onArchiveUnscheduledTask: Parameters<typeof InboxTaskSections>[0]["onArchiveUnscheduledTask"];
  onScheduledExpandedChange: (open: boolean) => void;
  onToggleScheduledExpanded: () => void;
  onCompletedExpandedChange: (open: boolean) => void;
  onToggleCompletedExpanded: () => void;
  onOverdueExpandedChange: (open: boolean) => void;
  onToggleOverdueExpanded: () => void;
  drag: {
    sensors: Parameters<typeof InboxTaskSections>[0]["sensors"];
    onDragStart: Parameters<typeof InboxTaskSections>[0]["onDragStart"];
    onDragEnd: Parameters<typeof InboxTaskSections>[0]["onDragEnd"];
    activeDragTask: Task | null;
  };
  pomodoro: Parameters<typeof InboxTaskSections>[0]["pomodoro"];
  batch: Parameters<typeof InboxTaskSections>[0]["batch"];
}

/**
 * PersonalTaskListView — 個人任務清單主區（工具列 + 空狀態 + 清單 + 折疊區）
 *
 * §Known Trap N：工具列永遠渲染，空狀態與清單是它的 sibling 而非 ternary 對立分支。
 */
export function PersonalTaskListView(props: PersonalTaskListViewProps) {
  const {
    currentView,
    searchQuery,
    activeFilterStatus,
    filteredTasks,
    todayActiveTasks,
    overdueTasks,
    completedTasks,
    explicitlyShowingDone,
    isPersonalInbox,
    inboxUnscheduledTasks,
    inboxScheduledTasks,
    allTasks,
    allTags,
    selectedTaskId,
    viewMode,
    quickAddInput,
    brainDumpRef,
    isInboxPickerOpen,
    smartDailyCap,
    inboxScheduledExpanded,
    completedExpanded,
    overdueExpanded,
    proactiveWrapping,
    showWrapUpButton,
    showAddToToday,
    canDrag,
    smartScheduleLabel,
    smartScheduleTitle,
    onStatusChange,
    onViewModeChange,
    onWrapUp,
    onQuickAddChange,
    onQuickAddSubmit,
    onOpenForm,
    onSelectTask,
    onToggleStatus,
    onToggleSubTask,
    onUpdatePriority,
    onUpdateTags,
    onTogglePin,
    onDelete,
    onDecline,
    onAddToToday,
    onHoverEnter,
    onHoverLeave,
    onSmartSchedule,
    onToggleInboxPicker,
    onChangeDailyCap,
    onCloseInboxPicker,
    onSmartScheduleBatch,
    onArchiveUnscheduledTask,
    onScheduledExpandedChange,
    onToggleScheduledExpanded,
    onCompletedExpandedChange,
    onToggleCompletedExpanded,
    onOverdueExpandedChange,
    onToggleOverdueExpanded,
    drag,
    pomodoro,
    batch,
  } = props;

  const commonTaskProps = {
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
    isSharedContext: false,
    onHoverEnter,
    onHoverLeave,
    canDrag,
    sensors: drag.sensors,
    onDragStart: drag.onDragStart,
    onDragEnd: drag.onDragEnd,
    activeDragTask: drag.activeDragTask,
    showAddToToday,
    pomodoro,
    batch,
  };

  return (
    <>
      {/* Toolbar — 永遠渲染（避免「點了進行中 → 該清單沒進行中任務 → 整個區塊走向 EmptyState → chip 消失」的陷阱。EmptyState 與 task list 改為 toolbar 下方的 sibling，而非 ternary 的對立分支。） */}
      <TaskListToolbar
        tasks={filteredTasks}
        activeStatus={activeFilterStatus}
        onStatusChange={onStatusChange}
        viewMode={viewMode}
        onViewModeChange={onViewModeChange}
        showWrapUpButton={showWrapUpButton}
        wrapUpDisabled={proactiveWrapping}
        onWrapUp={onWrapUp}
      />
      {/* Task list 區塊 — activeTasks 空時顯示對應空狀態,有任務時渲染清單 */}
      {searchQuery &&
      todayActiveTasks.length === 0 &&
      overdueTasks.length === 0 &&
      completedTasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center flex-1 py-12 px-4 text-center">
          <div className="text-[48px] mb-4 opacity-50">🔍</div>
          <h3
            className="text-[16px] font-semibold mb-2"
            style={{ color: "var(--text-primary)" }}
          >
            找不到符合的任務
          </h3>
          <p className="text-[14px]" style={{ color: "var(--text-tertiary)" }}>
            試試看其他關鍵字
          </p>
        </div>
      ) : currentView === "inbox" &&
        todayActiveTasks.length === 0 &&
        completedTasks.length === 0 ? (
        <BrainDumpEmptyState
          value={quickAddInput}
          onChange={onQuickAddChange}
          onSubmit={onQuickAddSubmit}
          textareaRef={brainDumpRef}
        />
      ) : todayActiveTasks.length === 0 &&
        overdueTasks.length === 0 &&
        completedTasks.length === 0 ? (
        <EmptyState
          onAddTask={() => onOpenForm(activeFilterStatus === "in-progress" ? "in-progress" : "todo")}
          variant={
            currentView === "today"
              ? "today"
              : currentView === "all"
                ? "all"
                : currentView === "tags"
                  ? "tags"
                  : currentView === "stats"
                    ? "stats"
                    : "general"
          }
        />
      ) : (
        <div className="flex flex-col gap-1">
          {isPersonalInbox ? (
            /* 個人收集箱雙區分組：尚未排期（上）＋ 已排好日期（下）
               守恆性由 partitionInboxActiveTasks 保證（零遺漏、零重複）
               其餘視圖（today / next7days / list / pinned / shared / explicitlyShowingDone）完全保留原單一清單渲染 */
            <InboxTaskSections
              unscheduledTasks={inboxUnscheduledTasks}
              scheduledTasks={inboxScheduledTasks}
              allTasks={allTasks}
              smartScheduleLabel={smartScheduleLabel}
              smartScheduleTitle={smartScheduleTitle}
              onSmartSchedule={onSmartSchedule}
              isInboxPickerOpen={isInboxPickerOpen}
              onToggleInboxPicker={onToggleInboxPicker}
              smartDailyCap={smartDailyCap}
              onChangeDailyCap={onChangeDailyCap}
              onCloseInboxPicker={onCloseInboxPicker}
              onSmartScheduleBatch={onSmartScheduleBatch}
              onArchiveUnscheduledTask={onArchiveUnscheduledTask}
              scheduledExpanded={inboxScheduledExpanded}
              onScheduledExpandedChange={onScheduledExpandedChange}
              onToggleScheduledExpanded={onToggleScheduledExpanded}
              {...commonTaskProps}
            />
          ) : (
            <PersonalTaskList
              tasks={todayActiveTasks}
              smartScheduleLabel={smartScheduleLabel}
              smartScheduleTitle={smartScheduleTitle}
              onSmartSchedule={onSmartSchedule}
              {...commonTaskProps}
            />
          )}

          {/* T2「已過期任務」＋ L6.5「已完成任務」折疊區 */}
          <TaskCollapsibleSections
            overdueTasks={overdueTasks}
            completedTasks={completedTasks}
            explicitlyShowingDone={explicitlyShowingDone}
            addToTodayLabel="轉今日任務"
            completedExpanded={completedExpanded}
            onCompletedExpandedChange={onCompletedExpandedChange}
            onToggleCompletedExpanded={onToggleCompletedExpanded}
            overdueExpanded={overdueExpanded}
            onOverdueExpandedChange={onOverdueExpandedChange}
            onToggleOverdueExpanded={onToggleOverdueExpanded}
            {...commonTaskProps}
          />
        </div>
      )}
    </>
  );
}

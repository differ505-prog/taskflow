"use client";

import type { Task } from "@/lib/types";
import type { SharedListData } from "@/lib/storage";
import { StatusFilterChips } from "@/components/shell/StatusFilterChips";
import { ArchivedTasksView } from "@/components/shell/ArchivedTasksView";
import { SharedListView } from "@/components/shell/SharedListView";
import { PersonalTaskListView } from "@/components/shell/PersonalTaskListView";
import { AppShellBanners } from "@/components/shell/AppShellBanners";
import LostAndFound from "@/components/LostAndFound";
import { UnifiedSmartScheduleBar } from "@/components/UnifiedSmartScheduleBar";
import type { InboxSmartModeProps } from "@/components/InboxTaskSections";

export interface AppShellMainContentProps {
  currentView: string;
  currentSharedListId: string | undefined;
  sharedLists: Record<string, SharedListData>;
  activeFilterStatus?: Task["status"];
  searchQuery: string;
  externalDateTitleMap?: Record<string, string[]>;
  isReadOnlyShared: boolean;
  // 分流結果
  sharedListTasks: Task[];
  sharedFilteredTasks: Task[];
  explicitlyShowingDone: boolean;
  filteredTasks: Task[];
  todayActiveTasks: Task[];
  overdueTasks: Task[];
  completedTasks: Task[];
  isPersonalInbox: boolean;
  inboxUnscheduledTasks: Task[];
  inboxScheduledTasks: Task[];
  tasks: Task[];
  allTags: string[];
  selectedTaskId: string | null;
  viewMode: "list" | "grid";
  quickAddInput: string;
  brainDumpRef: React.RefObject<HTMLTextAreaElement | null>;
  inboxScheduledExpanded: boolean;
  completedExpanded: boolean;
  overdueExpanded: boolean;
  proactiveWrapping: boolean;
  showWrapUpButton: boolean;
  showAddToToday: boolean;
  canDrag: boolean;
  smartScheduleLabel?: string;
  smartScheduleTitle?: string;
  smartMode: InboxSmartModeProps & {
    lostCount: number;
    unpickedLostCount: number;
    onEnterSmartMode: (initialTaskId?: string) => void;
    onSelectAllLost: () => void;
  };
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
  onScheduledExpandedChange: (open: boolean) => void;
  onToggleScheduledExpanded: () => void;
  onCompletedExpandedChange: (open: boolean) => void;
  onToggleCompletedExpanded: () => void;
  onOverdueExpandedChange: (open: boolean) => void;
  onToggleOverdueExpanded: () => void;
  onClearStatusFilter: () => void;
  onSharedToggleStatus: (id: string) => void;
  onSharedDelete: (id: string) => void;
  onSharedArchive: (id: string) => void;
  onSharedUpdatePriority: (id: string, priority: Task["priority"]) => void;
  onSharedUpdateTags: (id: string, tags: string[]) => void;
  drag: Parameters<typeof PersonalTaskListView>[0]["drag"];
  pomodoro: Parameters<typeof PersonalTaskListView>[0]["pomodoro"];
  batch: Parameters<typeof PersonalTaskListView>[0]["batch"];
}

/**
 * AppShellMainContent — 應用外殼的主內容區
 *
 * §Known Trap N：狀態篩選 chips 與個人清單工具列永遠渲染，
 * 空狀態與清單是工具列的 sibling 而非 ternary 的對立分支。
 */
export function AppShellMainContent(props: AppShellMainContentProps) {
  const {
    currentView,
    currentSharedListId,
    sharedLists,
    activeFilterStatus,
    searchQuery,
    externalDateTitleMap,
    isReadOnlyShared,
    sharedListTasks,
    sharedFilteredTasks,
    explicitlyShowingDone,
    filteredTasks,
    todayActiveTasks,
    overdueTasks,
    completedTasks,
    isPersonalInbox,
    inboxUnscheduledTasks,
    inboxScheduledTasks,
    tasks,
    allTags,
    selectedTaskId,
    viewMode,
    quickAddInput,
    brainDumpRef,
    inboxScheduledExpanded,
    completedExpanded,
    overdueExpanded,
    proactiveWrapping,
    showWrapUpButton,
    showAddToToday,
    canDrag,
    smartScheduleLabel,
    smartScheduleTitle,
    smartMode,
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
    onScheduledExpandedChange,
    onToggleScheduledExpanded,
    onCompletedExpandedChange,
    onToggleCompletedExpanded,
    onOverdueExpandedChange,
    onToggleOverdueExpanded,
    onClearStatusFilter,
    onSharedToggleStatus,
    onSharedDelete,
    onSharedArchive,
    onSharedUpdatePriority,
    onSharedUpdateTags,
    drag,
    pomodoro,
    batch,
  } = props;

  return (
    <div className="px-3 sm:px-6 py-4 sm:py-5 min-w-0 flex flex-col flex-1">
      {/* 今天視圖節慶橫幅 + Viewer 唯讀提示 */}
      <AppShellBanners
        currentView={currentView}
        externalDateTitleMap={externalDateTitleMap}
        isReadOnlyShared={isReadOnlyShared}
      />

      {/* Shared list filter chips — page-level top
          治本修法:當 currentView === "inbox"(預設)時,LostAndFound 會渲染在 shared list fragment 上方,
          把 fragment 內的 chips 擠到畫面中段。把 chips 提到 LostAndFound 之上,
          確保 shared list 篩選器永遠在 page 頂端可見。
          條件守門:`currentView !== "archived"`(archived 不顯示 chips);
          personal list 完全不受影響(個人清單 chips 仍在個人工具列)。 */}
      {currentSharedListId && sharedLists[currentSharedListId] && currentView !== "archived" && (
        <StatusFilterChips
          tasks={sharedListTasks}
          activeStatus={activeFilterStatus}
          onStatusChange={onStatusChange}
          className="mb-4"
        />
      )}

      {/* 統一智能排程頂部控制條（有失物招領時置於兩區最上方，共同支配配額與 1→2→3 優先序） */}
      {isPersonalInbox && smartMode.isOpen && smartMode.hasLostTasks && (
        <UnifiedSmartScheduleBar
          selectedCount={smartMode.selectedIds.length}
          lostCount={smartMode.lostCount}
          unpickedLostCount={smartMode.unpickedLostCount}
          dailyCap={smartMode.dailyCap}
          onChangeDailyCap={smartMode.onChangeDailyCap}
          onSelectAllLost={smartMode.onSelectAllLost}
          onReset={smartMode.onReset}
          onConfirm={smartMode.onConfirm}
          onClose={smartMode.onClose}
        />
      )}

      {/* 失物招領 — 只在 Inbox(任務大廳)頂端顯示
          死守「Today = 神聖專注區」:失物招領永遠不出現在「今天/禪模式」等專注視圖
          避免 ADHD 用戶進入「今天」時被昨天的過期任務焦慮擊垮 */}
      {currentView === "inbox" && (
        <LostAndFound
          isSmartMode={isPersonalInbox && smartMode.isOpen}
          onEnterSmartMode={isPersonalInbox ? smartMode.onEnterSmartMode : undefined}
          selectedIds={smartMode.selectedIds}
          assignmentById={smartMode.assignmentById}
          onTogglePick={smartMode.onTogglePick}
          dailyCap={smartMode.dailyCap}
        />
      )}

      {/* Shared List View */}
      {currentView === "archived" ? (
        <ArchivedTasksView />
      ) : currentSharedListId && sharedLists[currentSharedListId] ? (
        <SharedListView
          sharedListId={currentSharedListId}
          ownerName={sharedLists[currentSharedListId].ownerName}
          sharedListTasks={sharedListTasks}
          sharedFilteredTasks={sharedFilteredTasks}
          explicitlyShowingDone={explicitlyShowingDone}
          isReadOnlyShared={isReadOnlyShared}
          selectedTaskId={selectedTaskId}
          completedExpanded={completedExpanded}
          allTags={allTags}
          showAddToToday={showAddToToday}
          onSelectTask={onSelectTask}
          onAddToToday={onAddToToday}
          onClearStatusFilter={onClearStatusFilter}
          onToggleStatus={onSharedToggleStatus}
          onDelete={onSharedDelete}
          onArchive={onSharedArchive}
          onUpdatePriority={onSharedUpdatePriority}
          onUpdateTags={onSharedUpdateTags}
          onCompletedExpandedChange={onCompletedExpandedChange}
          onToggleCompletedExpanded={onToggleCompletedExpanded}
        />
      ) : (
        <PersonalTaskListView
          currentView={currentView}
          searchQuery={searchQuery}
          activeFilterStatus={activeFilterStatus}
          filteredTasks={filteredTasks}
          todayActiveTasks={todayActiveTasks}
          overdueTasks={overdueTasks}
          completedTasks={completedTasks}
          explicitlyShowingDone={explicitlyShowingDone}
          isPersonalInbox={isPersonalInbox}
          inboxUnscheduledTasks={inboxUnscheduledTasks}
          inboxScheduledTasks={inboxScheduledTasks}
          allTasks={tasks}
          allTags={allTags}
          selectedTaskId={selectedTaskId}
          viewMode={viewMode}
          quickAddInput={quickAddInput}
          brainDumpRef={brainDumpRef}
          smartMode={smartMode}
          inboxScheduledExpanded={inboxScheduledExpanded}
          completedExpanded={completedExpanded}
          overdueExpanded={overdueExpanded}
          proactiveWrapping={proactiveWrapping}
          showWrapUpButton={showWrapUpButton}
          showAddToToday={showAddToToday}
          canDrag={canDrag}
          smartScheduleLabel={smartScheduleLabel}
          smartScheduleTitle={smartScheduleTitle}
          onStatusChange={onStatusChange}
          onViewModeChange={onViewModeChange}
          onWrapUp={onWrapUp}
          onQuickAddChange={onQuickAddChange}
          onQuickAddSubmit={onQuickAddSubmit}
          onOpenForm={onOpenForm}
          onSelectTask={onSelectTask}
          onToggleStatus={onToggleStatus}
          onToggleSubTask={onToggleSubTask}
          onUpdatePriority={onUpdatePriority}
          onUpdateTags={onUpdateTags}
          onTogglePin={onTogglePin}
          onDelete={onDelete}
          onDecline={onDecline}
          onAddToToday={onAddToToday}
          onHoverEnter={onHoverEnter}
          onHoverLeave={onHoverLeave}
          onSmartSchedule={onSmartSchedule}
          onScheduledExpandedChange={onScheduledExpandedChange}
          onToggleScheduledExpanded={onToggleScheduledExpanded}
          onCompletedExpandedChange={onCompletedExpandedChange}
          onToggleCompletedExpanded={onToggleCompletedExpanded}
          onOverdueExpandedChange={onOverdueExpandedChange}
          onToggleOverdueExpanded={onToggleOverdueExpanded}
          drag={drag}
          pomodoro={pomodoro}
          batch={batch}
        />
      )}
    </div>
  );
}

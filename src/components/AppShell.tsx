"use client";

import { useState, useCallback, useEffect } from "react";
import { useApp } from "@/lib/AppContext";
import { useExternalCalendar } from "@/hooks/useExternalCalendar";
import { useConfirm } from "@/hooks/useConfirm";
import { useProactiveClosure } from "@/hooks/useProactiveClosure";
import { useAddToToday } from "@/hooks/useAddToToday";
import { useTaskHotkeys } from "@/hooks/useTaskHotkeys";
import type { Task, TaskList } from "@/lib/types";
import { AppShellHeader } from "./AppShellHeader";
import { DEFAULT_DAILY_HARD_CAP, saveDailyCap } from "@/lib/smartReschedule";
import { haptic } from "@/lib/haptics";
import { useTaskRouting } from "./shell/useTaskRouting";
import { useTaskGrouping } from "./shell/useTaskGrouping";
import { useInboxSmartSchedule } from "./shell/useInboxSmartSchedule";
import { useAppShellTaskControls } from "./shell/useAppShellTaskControls";
import { useCollapsiblePrefs } from "./shell/useCollapsiblePrefs";
import { AppShellMainContent } from "./shell/AppShellMainContent";
import { useAppShellSummary } from "./shell/useAppShellSummary";
import { useAppShellQuickAdd } from "./shell/useAppShellQuickAdd";
import { useAppShellLifecycle } from "./shell/useAppShellLifecycle";
import { useAppShellMainCallbacks } from "./shell/useAppShellMainCallbacks";
import { AppShellOverlays } from "./shell/AppShellOverlays";

interface AppShellProps {
  selectedTaskId: string | null;
  onSelectTask: (id: string) => void;
  onOpenSettings: () => void;
  onOpenListForm: () => void;
  onEditList: (list: TaskList) => void;
  onDeleteList: (id: string) => void;
  onOpenFlowTimer: () => void;
  onOpenMobileSidebar?: () => void;
  onOpenShareModal?: (list: TaskList, tasks: Task[]) => void;
  userMenu?: React.ReactNode;
  // ── 批次多選模式（PRO 專屬）─────────────────────
  batchMode?: boolean;
  batchSelectedIds?: Set<string>;
  onEnterBatchMode?: (firstSelectedId?: string) => void;
  onToggleBatchSelect?: (id: string) => void;
  onExitBatchMode?: () => void;
  onBatchComplete?: () => void;
  onBatchDelete?: () => void;
}

export function AppShell({
  selectedTaskId, onSelectTask,
  onOpenFlowTimer, onOpenMobileSidebar,
  onOpenShareModal, userMenu,
  batchMode = false, batchSelectedIds, onEnterBatchMode, onToggleBatchSelect,
  onExitBatchMode, onBatchComplete, onBatchDelete,
}: AppShellProps) {
  const {
    tasks, currentView, currentListId, currentSharedListId, sharedLists,
    lists,
    activeFilter, setActiveFilter,
    addTask, updateTask, deleteTask,
    quickAdd, getFilteredTasks,
    getTagCounts,
    toggleSubTask, completeTask,
    quickAddToShared, updateSharedTask, deleteSharedTask,
    getMyRole,
    reorderTasks,
    searchQuery,
  } = useApp();
  const confirm = useConfirm();
  // 「加入今日」共用動作（§Sonner 固定 id + updateTask 自動 markRecentlyWritten）
  const { addToToday } = useAddToToday();
  // 外部台灣節日(用於 today 視圖橫幅 — 對齊 CalendarView 內 desktop/mobile 同源)讀法)
  const { dateTitleMap: externalDateTitleMap } = useExternalCalendar();

  const listTasks = currentListId ? tasks.filter(t => t.listId === currentListId) : [];

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  // ── 折疊區展開偏好（已完成 / 已過期 / 收集箱已排期）────────────
  // 已抽至 useCollapsiblePrefs
  const {
    completedExpanded,
    setCompletedExpanded,
    toggleCompletedExpanded,
    overdueExpanded,
    setOverdueExpanded,
    toggleOverdueExpanded,
    inboxScheduledExpanded,
    setInboxScheduledExpanded,
    toggleInboxScheduledExpanded,
  } = useCollapsiblePrefs();


  const {
    quickAddInput,
    setQuickAddInput,
    quickAddHint,
    setQuickAddHint,
    sharedQuickAddInput,
    setSharedQuickAddInput,
    sharedQuickAddRef,
    quickAddRef,
    brainDumpRef,
    handleQuickAdd,
    handleSharedQuickAdd,
  } = useAppShellQuickAdd({
    quickAdd,
    quickAddToShared,
    currentListId,
    currentView,
    currentSharedListId,
  });

  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null);
  // 「進行中」空白區的新增按鈕，點進來預設建立 in-progress 任務
  const [formInitialStatus, setFormInitialStatus] = useState<"todo" | "in-progress">("todo");

  // T2-b「加入今日」:桌面版與手機版行為統一
  // - 已廢除舊「一鍵入禪 (Focus NOW)」機制(設 order = -1 + router.push 會搶 Zen 焦點 + 跳頁,違反多選場景)
  // - 桌面 hover 按鈕 + 手機左滑 = 呼叫同一個 addToToday hook(只設 dueDate=today)
  // - today 視圖:不需要(任務已在 today);archived:不啟用(避免已完成任務被拉回)
  // - shared list:addToToday 內部已處理(updateSharedTask)
  const showAddToToday = currentView !== "today" && currentView !== "archived";

  // ── 收集箱「撈取排程」面板狀態（Pull-based：預設全不選）────────────
  const [isInboxPickerOpen, setIsInboxPickerOpen] = useState(false);
  const [smartDailyCap, setSmartDailyCap] = useState<number>(DEFAULT_DAILY_HARD_CAP);

  useAppShellLifecycle({
    currentView,
    currentSharedListId,
    selectedTaskId,
    tasks,
    sharedLists,
    quickAddRef,
    setSmartDailyCap,
    setIsInboxPickerOpen,
    setQuickAddHint,
    onSelectTask,
  });

  const handleChangeSmartDailyCap = useCallback((cap: number) => {
    setSmartDailyCap(cap);
    saveDailyCap(cap);
    haptic("selection");
  }, []);

  // 觀看者模式：Viewer 在 shared list 是唯讀的
  const sharedRole = currentSharedListId ? getMyRole(currentSharedListId) : null;
  const isReadOnlyShared = !!currentSharedListId && sharedRole === "viewer";

  // Keyboard shortcut: T = 「加入今日」(需 hover 任務)
  useTaskHotkeys({
    hoveredTaskId,
    onAddToToday: addToToday,
  });

  const handleSubmit = (data: Parameters<typeof addTask>[0]) => {
    if (editingTask) {
      routeUpdateTask(editingTask.id, data);
    } else {
      // Ensure listId is set for new tasks (from list view or shared list)
      const withListId = { ...data, listId: data.listId ?? currentListId };
      addTask(withListId);
    }
    setEditingTask(null);
  };

  const filteredTasks = getFilteredTasks();
  const {
    sharedListTasks,
    sharedFilteredTasks,
    explicitlyShowingDone,
    activeTasks,
    completedTasks,
    overdueTasks,
    todayActiveTasks,
    isPersonalInbox,
    inboxTodayStr,
    inboxUnscheduledTasks,
    inboxScheduledTasks,
  } = useTaskGrouping({
    currentView,
    currentSharedListId,
    activeFilter,
    searchQuery,
    filteredTasks,
    sharedLists,
    tasks,
  });

  const {
    lostTasks,
    activeSmartPickedIds,
    unifiedSmartPlan,
    unifiedAssignmentById,
    unpickedLostCount,
    toggleSmartPick,
    ensureSmartPick,
    selectAllLost,
    resetSmartPicks,
    smartLabel: inboxSmartLabel,
    smartTitle: inboxSmartTitle,
    handleSmartScheduleOne,
    handleSmartScheduleBatch,
    handleArchiveUnscheduledTask,
  } = useInboxSmartSchedule({
    tasks,
    todayStr: inboxTodayStr,
    dailyCap: smartDailyCap,
    unscheduledTasks: inboxUnscheduledTasks,
    isPersonalInbox,
    isSmartMode: isInboxPickerOpen,
    updateTask,
    onBatchScheduled: () => setIsInboxPickerOpen(false),
  });

  useEffect(() => {
    if (isInboxPickerOpen && lostTasks.length === 0 && inboxUnscheduledTasks.length === 0) {
      setIsInboxPickerOpen(false);
    }
  }, [isInboxPickerOpen, lostTasks.length, inboxUnscheduledTasks.length]);

  const handleEnterSmartMode = useCallback(
    (initialTaskId?: string) => {
      setIsInboxPickerOpen(true);
      if (initialTaskId) {
        ensureSmartPick(initialTaskId);
      }
    },
    [ensureSmartPick],
  );

  const {
    routeUpdateTask,
    routeCompleteTask,
    routeDeleteTask,
    routeDeclineTask,
    routeToggleSubTask,
  } = useTaskRouting({
    activeTasks,
    completedTasks,
    sharedLists,
    lists,
    updateTask,
    updateSharedTask,
    deleteTask,
    deleteSharedTask,
    completeTask,
    toggleSubTask,
  });

  const { focusSummary, stats, currentListName } = useAppShellSummary({
    currentView,
    currentSharedListId,
    currentListId,
    lists,
    sharedLists,
    tasks,
    filteredTasks,
    sharedFilteredTasks,
    selectedTaskId,
  });

  // 「今天先這樣」按鈕透過 useProactiveClosure 統一資料流
  // 與 Zen 模式 TodayWrapUpButton 共用 hook,行為鎖死一致
  // §Hooks-Rules:hook 必須在條件外呼叫;按鈕本身用條件渲染控制可見性
  const { wrapUp: proactiveWrap, wrapping: proactiveWrapping } = useProactiveClosure({
    onBeforeWrap: async (pending) => {
      const ok = await confirm({
        title: "今天先這樣？",
        message: `把 ${pending.length} 項未完成的任務收起來,明天又是新的開始。`,
        confirmText: "好,明天再說",
        cancelText: "再想想",
        tone: "info",
      });
      return ok;
    },
  });
  const showWrapUpButton =
    !["today", "next7days", "list", "archived"].includes(currentView) &&
    filteredTasks.some((t) => t.status !== "done");

  const taskControls = useAppShellTaskControls({ activeTasks, reorderTasks, routeUpdateTask });
  const canDrag = !currentSharedListId && !taskControls.isMobile;
  const handleSelectTask = (taskId: string) => onSelectTask(taskId);

  const mainCallbacks = useAppShellMainCallbacks({
    currentSharedListId,
    sharedFilteredTasks,
    setInboxScheduledExpanded,
    setCompletedExpanded,
    setOverdueExpanded,
    updateSharedTask,
    deleteSharedTask,
  });

  return (
    <div className="flex flex-col flex-1">
      {/* Top Header */}
      <AppShellHeader
        listInfo={{
          currentListId,
          currentSharedListId,
          currentListName,
          lists,
          sharedLists,
        }}
        stats={{ today: stats.today, overdue: stats.overdue }}
        focusSummary={{
          todayMinutes: focusSummary.todayMinutes,
          totalMinutes: focusSummary.totalMinutes,
        }}
        listTasks={listTasks}
        isInboxView={currentView === "inbox"}
        isReadOnlyShared={isReadOnlyShared}
        onOpenMobileSidebar={onOpenMobileSidebar}
        onOpenShareModal={onOpenShareModal}
        onOpenFlowTimer={onOpenFlowTimer}
        onOpenNewTask={() => { setFormInitialStatus("todo"); setIsFormOpen(true); }}
        quickAddInput={quickAddInput}
        onQuickAddInputChange={setQuickAddInput}
        onQuickAddSubmit={handleQuickAdd}
        quickAddHint={quickAddHint}
        quickAddRef={quickAddRef}
        sharedQuickAddInput={sharedQuickAddInput}
        onSharedQuickAddInputChange={setSharedQuickAddInput}
        onSharedQuickAddSubmit={handleSharedQuickAdd}
        sharedQuickAddRef={sharedQuickAddRef}
        userMenu={userMenu}
      />

        {/* Main Content — explicit height chain via h-[calc(...)] */}
        <main className={`flex-shrink-0 flex flex-row md:flex-row h-[calc(100dvh-var(--header-height,64px)-var(--search-bar-height,52px)-var(--safe-area-bottom,60px))] md:h-[calc(100vh-var(--header-height,64px)-var(--search-bar-height,52px))] ${selectedTaskId ? "md:max-w-[calc(100vw-480px-1px)]" : ""}`}>
          {/* Scroll wrapper: explicit height so inner overflow-y-auto calculates bounds correctly */}
          <div className="flex flex-col min-h-0 w-full h-full">
          {/* Left: Task list — scroll container */}
          <div
            style={{ WebkitOverflowScrolling: "touch" }}
            className={`flex-1 min-h-0 overflow-y-auto overscroll-contain h-full pb-[calc(60px+env(safe-area-inset-bottom,0px)+12px)] ${selectedTaskId ? "hidden md:flex md:flex-col md:pb-5" : "flex flex-col"}`}
          >
            <AppShellMainContent
              currentView={currentView}
              currentSharedListId={currentSharedListId}
              sharedLists={sharedLists}
              activeFilterStatus={activeFilter.status}
              searchQuery={searchQuery}
              externalDateTitleMap={externalDateTitleMap}
              isReadOnlyShared={isReadOnlyShared}
              sharedListTasks={sharedListTasks}
              sharedFilteredTasks={sharedFilteredTasks}
              explicitlyShowingDone={explicitlyShowingDone}
              filteredTasks={filteredTasks}
              todayActiveTasks={todayActiveTasks}
              overdueTasks={overdueTasks}
              completedTasks={completedTasks}
              isPersonalInbox={isPersonalInbox}
              inboxUnscheduledTasks={inboxUnscheduledTasks}
              inboxScheduledTasks={inboxScheduledTasks}
              tasks={tasks}
              allTags={Object.keys(getTagCounts())}
              selectedTaskId={selectedTaskId}
              viewMode={viewMode}
              quickAddInput={quickAddInput}
              brainDumpRef={brainDumpRef}
              inboxScheduledExpanded={inboxScheduledExpanded}
              completedExpanded={completedExpanded}
              overdueExpanded={overdueExpanded}
              proactiveWrapping={proactiveWrapping}
              showWrapUpButton={showWrapUpButton}
              showAddToToday={showAddToToday}
              canDrag={canDrag}
              smartScheduleLabel={inboxSmartLabel}
              smartScheduleTitle={inboxSmartTitle}
              smartMode={{
                isOpen: isInboxPickerOpen,
                selectedIds: activeSmartPickedIds,
                assignmentById: unifiedAssignmentById,
                dailyCap: smartDailyCap,
                hasLostTasks: lostTasks.length > 0,
                lostCount: lostTasks.length,
                unpickedLostCount,
                onToggleOpen: () => setIsInboxPickerOpen((prev) => !prev),
                onEnterSmartMode: handleEnterSmartMode,
                onTogglePick: toggleSmartPick,
                onSelectAllLost: selectAllLost,
                onChangeDailyCap: handleChangeSmartDailyCap,
                onReset: resetSmartPicks,
                onConfirm: () => handleSmartScheduleBatch(unifiedSmartPlan),
                onClose: () => setIsInboxPickerOpen(false),
                onArchiveTask: handleArchiveUnscheduledTask,
              }}
              onStatusChange={(status) => setActiveFilter({ ...activeFilter, status })}
              onViewModeChange={setViewMode}
              onWrapUp={() => { void proactiveWrap(filteredTasks); }}
              onQuickAddChange={setQuickAddInput}
              onQuickAddSubmit={handleQuickAdd}
              onOpenForm={(status) => {
                setFormInitialStatus(status === "in-progress" ? "in-progress" : "todo");
                setIsFormOpen(true);
              }}
              onSelectTask={handleSelectTask}
              onToggleStatus={routeCompleteTask}
              onToggleSubTask={routeToggleSubTask}
              onUpdatePriority={(id, p) => routeUpdateTask(id, { priority: p })}
              onUpdateTags={(id, tags) => routeUpdateTask(id, { tags })}
              onTogglePin={(id) =>
                routeUpdateTask(id, { isPinned: !tasks.find((t) => t.id === id)?.isPinned })
              }
              onDelete={routeDeleteTask}
              onDecline={routeDeclineTask}
              onAddToToday={addToToday}
              onHoverEnter={setHoveredTaskId}
              onHoverLeave={(id) => setHoveredTaskId((prev) => (prev === id ? null : prev))}
              onSmartSchedule={handleSmartScheduleOne}
              onScheduledExpandedChange={mainCallbacks.onScheduledExpandedChange}
              onToggleScheduledExpanded={toggleInboxScheduledExpanded}
              onCompletedExpandedChange={mainCallbacks.onCompletedExpandedChange}
              onToggleCompletedExpanded={toggleCompletedExpanded}
              onOverdueExpandedChange={mainCallbacks.onOverdueExpandedChange}
              onToggleOverdueExpanded={toggleOverdueExpanded}
              onClearStatusFilter={() =>
                setActiveFilter({ ...activeFilter, status: undefined })
              }
              onSharedToggleStatus={mainCallbacks.onSharedToggleStatus}
              onSharedDelete={mainCallbacks.onSharedDelete}
              onSharedArchive={mainCallbacks.onSharedArchive}
              onSharedUpdatePriority={mainCallbacks.onSharedUpdatePriority}
              onSharedUpdateTags={mainCallbacks.onSharedUpdateTags}
              drag={{
                sensors: taskControls.sensors,
                onDragStart: taskControls.handleDragStart,
                onDragEnd: taskControls.handleDragEnd,
                activeDragTask: taskControls.activeDragTask ?? null,
              }}
              pomodoro={{
                pomodoroState: taskControls.getTaskPomodoroState,
                pomodoroSecondsLeft: taskControls.flowTimer.secondsLeft,
                onStartPomodoro: taskControls.handleStartTaskPomodoro,
                onPausePomodoro: taskControls.handlePauseTaskPomodoro,
                onResumePomodoro: taskControls.handleResumeTaskPomodoro,
                onStopPomodoro: taskControls.handleStopTaskPomodoro,
              }}
              batch={{
                batchMode,
                batchSelectedIds,
                onEnterBatchMode,
                onToggleBatchSelect,
              }}
            />

            {/* 解決 flex scroll 容器 padding-bottom 被忽略的 bug：用 spacer 取代 pb */}
            <div className="h-[calc(72px+env(safe-area-inset-bottom,0px)+16px)] flex-shrink-0" />
          </div>
          </div>{/* end scroll wrapper */}
        </main>

      <AppShellOverlays
        isFormOpen={isFormOpen}
        onCloseForm={() => { setIsFormOpen(false); setEditingTask(null); }}
        onSubmitForm={handleSubmit}
        editingTask={editingTask}
        currentListId={currentListId}
        currentView={currentView}
        formInitialStatus={formInitialStatus}
        currentSharedListId={currentSharedListId}
        selectedTaskId={selectedTaskId}
        onOpenNewMobileTask={() => {
          setFormInitialStatus("todo");
          setIsFormOpen(true);
          setEditingTask(null);
        }}
        batchMode={batchMode}
        selectedCount={batchSelectedIds?.size ?? 0}
        onExitBatchMode={onExitBatchMode ?? (() => {})}
        onBatchComplete={onBatchComplete ?? (() => {})}
        onBatchDelete={onBatchDelete ?? (() => {})}
      />
    </div>
  );
}

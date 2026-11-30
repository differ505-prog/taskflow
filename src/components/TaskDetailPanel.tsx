"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useApp } from "@/lib/AppContext";
import { useAuth } from "@/lib/AuthContext";
import { logger } from "@/lib/logger";
import { getTagColors } from "@/lib/storage";
import { useSubTaskCollapse } from "@/hooks/useSubTaskCollapse";
import { useVoiceRecognition } from "@/hooks/useVoiceRecognition";
import { useConfirm } from "@/hooks/useConfirm";
import { useKeyboardOffset } from "@/hooks/useKeyboardOffset";
import { useSelectedTask } from "@/hooks/useSelectedTask";
import { useDeclineTask } from "@/hooks/useDeclineTask";
import { useRhythmSettings } from "@/hooks/useRhythmSettings";
import { getLocalToday } from "@/lib/dateUtils";
import { getSourcePlanDisplayName, isPlanPaused } from "@/lib/sourcePlan";
import { incrementOutputCount } from "@/lib/outputCount";
import { deleteFile } from "@/lib/storageUpload";
import { TaskDetailHeader } from "./task-detail/TaskDetailHeader";
import { TaskTitleSection } from "./task-detail/TaskTitleSection";
import { SubTaskSection } from "./task-detail/SubTaskSection";
import { TaskMetaGrid } from "./task-detail/TaskMetaGrid";
import { DescriptionSection } from "./task-detail/DescriptionSection";
import { ScheduleSection } from "./task-detail/ScheduleSection";
import { RecurrenceSection } from "./task-detail/RecurrenceSection";
import { TaskStatusSection } from "./task-detail/TaskStatusSection";
import { TaskCommentsSection } from "./task-detail/TaskCommentsSection";
import { useTaskDetailState } from "./task-detail/useTaskDetailState";
import { useTaskDetailRouting } from "./task-detail/useTaskDetailRouting";
import { useTaskDetailTags } from "./task-detail/useTaskDetailTags";
import { useTaskDetailSwipe } from "./task-detail/useTaskDetailSwipe";

interface TaskDetailPanelProps {
  /** Bug 2 fix：傳 ID 而非 Task 物件，避免 snapshot 過時 */
  taskId: string;
  onClose?: () => void;
}

/**
 * 外層守衛：taskId 空或任務已刪除時不渲染。
 *
 * 所有 hooks 一律放在內層 <TaskDetailPanelInner>，確保任何 render 分支下
 * hook 呼叫順序一致（React Rules of Hooks / Biome useHookAtTopLevel）。
 */
export function TaskDetailPanel({ taskId, onClose }: TaskDetailPanelProps) {
  const task = useSelectedTask(taskId); // Bug 2 fix：永遠拿 store 裡的最新任務
  if (!taskId || !task) return null;
  return <TaskDetailPanelInner taskId={taskId} onClose={onClose} />;
}

function TaskDetailPanelInner({ taskId, onClose }: TaskDetailPanelProps) {
  const task = useSelectedTask(taskId)!;
  // 效能防線：只有單一開啟的詳情面板讀取節奏設定（列表 N 筆任務不會各打一次 Supabase）
  const { settings: rhythmSettings } = useRhythmSettings();
  const {
    updateTask,
    deleteTask,
    moveTaskToShared,
    updateSharedTask,
    deleteSharedTask,
    sharedLists,
    lists,
    getTagCounts,
    markEditingActivity,
    clearEditingActivity,
    reorderSubTasks,
  } = useApp();
  const { user } = useAuth();
  const confirm = useConfirm();
  const keyboard = useKeyboardOffset();
  const collapseScope = user?.uid ?? "anon";
  const { isCollapsed: isDoneCollapsed, toggle: toggleDoneCollapse } = useSubTaskCollapse(
    task.id,
    task.subTasks || [],
    collapseScope,
  );
  const { canDecline, decline } = useDeclineTask();

  // 持續輸入保護（§26 類別 A 子模式，詳情面板防護）：
  // - 面板開啟期間 → 標記 task 為「編輯中」,realtime echo 不會覆蓋本地版本
  // - 任一欄位 keystroke → 重置活動計時,延長 30 秒保護窗
  // - 面板關閉 → 結束編輯狀態,回歸既有 5 秒窗(避免永遠不釋放)
  useEffect(() => {
    markEditingActivity(task.id);
    return () => clearEditingActivity(task.id);
  }, [task.id, markEditingActivity, clearEditingActivity]);

  const scrollRef = useRef<HTMLDivElement>(null);

  // 任務切換時滾動到面板頂部（確保 DOM 完全渲染後執行）
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const doScroll = () => el.scrollTo({ top: 0, behavior: "instant" });
    doScroll();
    requestAnimationFrame(doScroll);
    setTimeout(doScroll, 50);
  }, [task.id]);

  const [tagColors, setTagColors] = useState<Record<string, string>>({});
  useEffect(() => {
    setTagColors(getTagColors());
  }, []);

  // ── 路由判斷：任務是否位於共享清單 ─────────────────────────
  const routing = useTaskDetailRouting({
    task,
    lists,
    sharedLists,
    updateTask,
    updateSharedTask,
    deleteTask,
    deleteSharedTask,
  });
  const { handleUpdateTask, handleDeleteTask, setRouteListId } = routing;

  const state = useTaskDetailState({
    task,
    handleUpdateTask,
    markEditingActivity,
    reorderSubTasks,
  });

  // 任務切換時把 server snapshot 同步回本地欄位
  useEffect(() => {
    state.syncLocalState();
    // 僅在任務切換時同步（避免每次 render 重置使用者輸入）
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task.id]);

  // 語音輸入
  const { isRecording, interimText, voiceError, toggle, reset } = useVoiceRecognition((text) => {
    state.setTitle(text);
  });

  // 歸屬模板資訊卡資料（休眠狀態只在單一開啟的詳情面板判定，避免列表 N 筆重複請求）
  const sourcePlanDisplayName = getSourcePlanDisplayName(task.sourcePlan);
  const isSourcePlanPaused = sourcePlanDisplayName
    ? isPlanPaused(task.sourcePlan?.id, rhythmSettings.pausedPlans, getLocalToday())
    : false;

  /**
   * ListChipPicker onChange 攔截器：偵測「個人清單 → 共享清單」轉換時跳出確認。
   * - 個人 → 個人：直接 setListId（debounced 寫入）
   * - 共享 → 個人：直接 setListId（debounced 寫入；既有 sync 邏輯處理）
   * - 個人 → 共享：§FIX-D2 跳出 confirm；確認後呼叫 moveTaskToShared 明確搬遷（不再依賴 updateTask 隱式雙寫）
   * - 共享 → 共享：直接 setListId（debounced 寫入）
   */
  const handleListIdChange = useCallback(
    async (nextId: string | undefined) => {
      if (nextId === state.listId) return;
      const prevList = lists.find((l) => l.id === state.listId);
      const nextList = lists.find((l) => l.id === nextId);
      const prevIsShared = Boolean(prevList?.sharedId);
      const nextIsShared = Boolean(nextList?.sharedId);
      // 個人 → 共享：跳出正向確認（§5 情緒包裝原則：正向語氣、不用「警告」/「遷移」等工程詞）
      if (!prevIsShared && nextIsShared) {
        const ok = await confirm({
          title: "移到共享清單？",
          message: `這項任務會搬進「${nextList?.icon ?? ""} ${nextList?.name ?? ""}」，所有協作成員都能看到並編輯。`,
          impactDetail: "你隨時可以再搬回個人清單。",
          confirmText: "好，搬過去",
          cancelText: "先不要",
          tone: "info",
        });
        if (!ok) return;
        // §FIX-D2:明確呼叫 moveTaskToShared,不走 updateTask 隱式雙寫
        if (!nextId) return; // shared 目標必須有 listId
        const moved = moveTaskToShared(task.id, nextId);
        if (!moved) {
          // 搬遷失敗（如 shared snapshot 未就緒）→ picker 視覺回彈
          return;
        }
        // §BUG-FIX: moveTaskToShared 已同步 setTasks，任務已從個人清單移除。
        // 若此時 setListId(nextId)，面板 local state 會是 shared listId，
        // 但父層 `task` prop 可能還是舊的（listId=收集箱），
        // 導致 handleUpdateTask 的 routing 走到錯誤路徑。
        // 改為：直接關閉面板，讓父層重新 render 並以正確 task prop 重開面板。
        onClose?.();
        return;
      }
      state.setListId(nextId);
      setRouteListId(nextId);
    },
    [state, lists, confirm, moveTaskToShared, task.id, onClose],
  );

  const counts: Record<string, number> = getTagCounts();

  const tags = useTaskDetailTags({
    tags: state.tags,
    setTags: state.setTags,
    counts,
  });

  // ESC 取消 / Enter 儲存（全域鍵盤熱鍵，input 外才生效）
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
        return;
      // IME composition 防護（內聯，不依賴 React.KeyboardEvent）
      const native = (e as unknown as { nativeEvent?: { isComposing?: boolean } }).nativeEvent;
      if (native?.isComposing) return;
      // ConfirmDialog 開著時跳過，避免 Enter 觸發儲存而非確認刪除
      if (document.querySelector('[role="dialog"]')) return;
      if (e.key === "Escape" && onClose) {
        e.preventDefault();
        onClose();
      }
      if (e.key === "Enter") {
        e.preventDefault();
        state.handleSave();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [state, onClose]);

  const handleDelete = async () => {
    const ok = await confirm({
      intent: "delete",
      title: `刪除任務「${task.title}」`,
      message: "此任務的所有資料（子任務、附件、註解）將一併移除,此操作無法復原。",
      tone: "danger",
    });
    if (ok) {
      handleDeleteTask(task.id);
      onClose?.();
    }
  };

  /** 🛡️ 勇敢說不 — 守住注意力（僅 Q3 可委派 / Q4 暫緩且未完成未封存） */
  const handleDecline = () => {
    decline(task, handleUpdateTask);
    onClose?.();
  };

  const [commentsDrawerOpen, setCommentsDrawerOpen] = useState(false);

  // Native swipe to close functionality
  const { swipeX, handleTouchStart, handleTouchMove, handleTouchEnd } = useTaskDetailSwipe(onClose);

  const panelStyle = onClose
    ? {
        transform: `translateX(${swipeX}px)`,
        transition: swipeX === 0 ? "transform 0.25s ease-out" : "none",
        maxHeight: keyboard > 0 ? `calc(100vh - ${keyboard}px)` : undefined,
      }
    : { maxHeight: keyboard > 0 ? `calc(100vh - ${keyboard}px)` : undefined };

  return (
    <div
      className="flex flex-col h-full"
      onTouchStart={onClose ? handleTouchStart : undefined}
      onTouchMove={onClose ? handleTouchMove : undefined}
      onTouchEnd={onClose ? handleTouchEnd : undefined}
      style={panelStyle}
    >
      {/* Swipe indicator */}
      {onClose && swipeX < 0 && (
        <div
          className="absolute top-1/2 left-3 -translate-y-1/2 z-10 pointer-events-none"
          style={{ opacity: Math.min(1, Math.abs(swipeX) / 100) }}
        >
          <svg className="w-4 h-7" viewBox="0 0 16 28" fill="none">
            <path
              d="M10 6L4 14L10 22"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ color: "var(--text-tertiary)" }}
            />
          </svg>
        </div>
      )}

      <TaskDetailHeader
        status={state.status}
        isPinned={!!task.isPinned}
        showSaved={state.showSaved}
        onClose={onClose}
        onMarkDone={() => {
          state.setStatus("done");
          handleUpdateTask(task.id, { status: "done" });
          onClose?.();
        }}
        onTogglePin={() => handleUpdateTask(task.id, { isPinned: !task.isPinned })}
        onDelete={handleDelete}
      />

      {/* Form body */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto p-6 space-y-5 pb-24">
        <TaskTitleSection
          title={state.title}
          listId={state.listId}
          lists={lists}
          isRecording={isRecording}
          interimText={interimText}
          voiceError={voiceError}
          sourcePlanDisplayName={sourcePlanDisplayName}
          sourcePlanId={task.sourcePlan?.id}
          isSourcePlanPaused={isSourcePlanPaused}
          onTitleChange={state.setTitle}
          onListIdChange={handleListIdChange}
          onToggleVoice={toggle}
          onResetVoice={reset}
          onClose={onClose}
        />

        <SubTaskSection
          subTasks={state.subTasks}
          editingSubId={state.editingSubId}
          subtaskInputValue={state.subtaskInputValue}
          isDoneCollapsed={isDoneCollapsed}
          onSubtaskInputChange={state.setSubtaskInputValue}
          onAddSubTask={state.addSubTask}
          onToggleSubTask={state.toggleSubTask}
          onEditSubTask={state.setEditingSubId}
          onEditCommit={state.commitEditSubTask}
          onDeleteSubTask={state.deleteSubTask}
          onToggleDoneCollapse={toggleDoneCollapse}
          onDragEnd={state.handleSubTaskDragEnd}
          subtaskInputRef={state.subtaskInputRef}
        />

        <TaskMetaGrid
          task={task}
          priority={state.priority}
          tags={state.tags}
          attachments={state.attachments}
          tagInput={tags.tagInput}
          tagColors={tagColors}
          showTagPanel={tags.showTagPanel}
          showSuggestions={tags.showSuggestions}
          suggestions={tags.suggestions}
          canDecline={canDecline(task)}
          onPriorityChange={state.setPriority}
          onDecline={handleDecline}
          onToggleTagPanel={tags.toggleTagPanel}
          onTagInputChange={tags.handleTagInputChange}
          onTagInputFocus={tags.handleTagInputFocus}
          onSelectSuggestion={tags.selectSuggestion}
          onAddTag={tags.addTag}
          onRemoveTag={tags.removeTag}
          onTagPanelBlur={tags.closeSuggestions}
          onRemoveAttachment={(attachment) => {
            if (attachment.storagePath) {
              deleteFile(attachment.storagePath).catch((err) => {
                logger
                  .ns("TaskDetailPanel")
                  .warn("Failed to delete attachment from storage", { error: err });
              });
            }
            const next = state.attachmentsRef.current.filter((a) => a.id !== attachment.id);
            state.attachmentsRef.current = next;
            state.setAttachments(next);
            markEditingActivity(task.id);
            handleUpdateTask(task.id, { attachments: next });
            state.flashSaved();
          }}
          onFilesUploaded={(newAttachments) => {
            const next = [...state.attachmentsRef.current, ...newAttachments];
            state.attachmentsRef.current = next;
            state.setAttachments(next);
            markEditingActivity(task.id);
            handleUpdateTask(task.id, { attachments: next });
            state.flashSaved();
          }}
        />

        {/* Status */}
        <TaskStatusSection status={state.status} onChange={state.setStatus} />

        <DescriptionSection
          description={state.description}
          isEditingDesc={state.isEditingDesc}
          isDescExpanded={state.isDescExpanded}
          onChange={state.setDescription}
          onStartEditing={() => state.setIsEditingDesc(true)}
          onStopEditing={() => state.setIsEditingDesc(false)}
          onExpand={() => state.setIsDescExpanded(true)}
          onCollapse={() => state.setIsDescExpanded(false)}
        />

        <ScheduleSection
          task={task}
          startDate={state.startDate}
          dueDate={state.dueDate}
          dueTime={state.dueTime}
          outputTargetCount={state.outputTargetCount}
          outputTargetUnit={state.outputTargetUnit}
          durationMinutes={state.durationMinutes}
          onDatesChange={(nextStart, nextDue) => {
            state.setStartDate(nextStart);
            state.setDueDate(nextDue);
          }}
          onClearDates={state.handleClearDate}
          onDueTimeChange={state.setDueTime}
          onOutputCountChange={state.setOutputTargetCount}
          onOutputUnitChange={state.setOutputTargetUnit}
          onDurationChange={state.setDurationMinutes}
          onIncrementOutput={() =>
            handleUpdateTask(task.id, {
              outputCount: incrementOutputCount(task.outputCount),
            })
          }
        />

        <RecurrenceSection
          recurrenceType={state.recurrenceType}
          recurrenceInterval={state.recurrenceInterval}
          recurrenceDaysOfWeek={state.recurrenceDaysOfWeek}
          recurrenceDayOfMonth={state.recurrenceDayOfMonth}
          recurrenceWeekOfMonth={state.recurrenceWeekOfMonth}
          recurrenceWeekday={state.recurrenceWeekday}
          recurrenceEndDate={state.recurrenceEndDate}
          dueDate={state.dueDate}
          completedCount={task.recurrence?.completedCount ?? 0}
          onTypeChange={state.setRecurrenceType}
          onIntervalChange={state.setRecurrenceInterval}
          onToggleDayOfWeek={(day) =>
            state.setRecurrenceDaysOfWeek(
              state.recurrenceDaysOfWeek.includes(day)
                ? state.recurrenceDaysOfWeek.filter((d) => d !== day)
                : [...state.recurrenceDaysOfWeek, day],
            )
          }
          onDayOfMonthChange={state.setRecurrenceDayOfMonth}
          onWeekOfMonthChange={state.setRecurrenceWeekOfMonth}
          onWeekdayChange={state.setRecurrenceWeekday}
          onEndDateChange={state.setRecurrenceEndDate}
        />

        {/* Comments */}
        <TaskCommentsSection taskId={task.id} taskTitle={task.title} />
      </div>
    </div>
  );
}

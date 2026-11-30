"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import type { Attachment, Priority, Task, TaskStatus } from "@/lib/types";
import { useApp } from "@/lib/AppContext";
import { useKeyboardOffset } from "@/hooks/useKeyboardOffset";
import { useAIShredder } from "@/hooks/useAIShredder";
import { useGhostButton } from "@/hooks/useGhostButton";
import { AIShredPreviewSheet } from "./AIShredPreviewSheet";
import { Button } from "@/components/ui/Button";
import { isComposingSubmit } from "@/utils/imeGuard";
import { logEvent } from "@/lib/eventLog";
import { toast } from "sonner";
import { SELECT_ARROW } from "./task-form/constants";
import { useTaskFormState } from "./task-form/useTaskFormState";
import { TaskFormTitleSection } from "./task-form/TaskFormTitleSection";
import { TaskFormDetailsSection } from "./task-form/TaskFormDetailsSection";
import { TaskFormListAndPriority } from "./task-form/TaskFormListAndPriority";
import { TaskFormScheduling } from "./task-form/TaskFormScheduling";
import { TaskFormRecurrence } from "./task-form/TaskFormRecurrence";
import { TaskFormTags } from "./task-form/TaskFormTags";
import { TaskFormSubTasks } from "./task-form/TaskFormSubTasks";

interface TaskFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (
    data: Omit<
      Task,
      "id" | "createdAt" | "updatedAt" | "focusMinutes" | "isArchived" | "order"
    >,
  ) => void;
  initialData?: Task | null;
  currentListId?: string;
  /** 當前視圖：新增任務時預設日期的參考 */
  currentView?: string;
  onDeleteAttachment?: (attachment: Attachment) => void;
  /** 新增任務時的預設狀態（編輯模式忽略） */
  initialStatus?: TaskStatus;
  /** 新增任務時的預設優先度（編輯模式忽略）— 用於象限視圖快速新增 */
  initialPriority?: Priority;
}

/**
 * TaskForm — 新增／編輯任務表單
 *
 * 本檔只負責「組裝」：所有欄位狀態集中在 task-form/useTaskFormState，
 * 各區塊 UI 拆到 task-form/ 底下的子元件，單檔行數控制在 450 行以內。
 */
export function TaskForm({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  currentListId,
  currentView,
  onDeleteAttachment,
  initialStatus,
  initialPriority,
}: TaskFormProps) {
  const { lists, getTagCounts } = useApp();
  const keyboard = useKeyboardOffset();
  const aiShredder = useAIShredder();
  // 假門測試 B：無限次 AI 粉碎 — 額度用完時切換為幽靈按鈕
  const unlimitedShredGhost = useGhostButton({ buttonId: "unlimited_shred" });

  const form = useTaskFormState({
    isOpen,
    initialData,
    currentListId,
    currentView,
    initialStatus,
    initialPriority,
    getTagCounts,
  });

  // Esc 關閉
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    // 擋 IME composition 期間的 Enter：keyDown 攔不住，因為有些瀏覽器在 form submit 才 fire
    if (isComposingSubmit(e)) return;
    e.preventDefault();
    if (!form.title.trim()) {
      form.setErrors({ title: "必填" });
      form.titleRef.current?.focus();
      return;
    }

    const { recurrenceType, recurrenceInterval, recurrenceDaysOfWeek, recurrenceDayOfMonth } =
      form;
    let recurrence: Task["recurrence"];
    if (recurrenceType !== "none") {
      recurrence = {
        pattern: recurrenceType as NonNullable<Task["recurrence"]>["pattern"],
        interval: recurrenceInterval,
        completedCount: initialData?.recurrence?.completedCount || 0,
        daysOfWeek: recurrenceType === "weekly" ? recurrenceDaysOfWeek : undefined,
        dayOfMonth:
          recurrenceType === "monthly" && form.recurrenceWeekOfMonth === undefined
            ? recurrenceDayOfMonth
            : undefined,
        weekOfMonth: recurrenceType === "monthly" ? form.recurrenceWeekOfMonth : undefined,
        weekday: recurrenceType === "monthly" ? form.recurrenceWeekday : undefined,
        endDate: form.recurrenceEndDate || undefined,
      };
    }

    const subTasks = form.subTaskInputs.map((title, i) => ({
      id: initialData?.subTasks?.[i]?.id || `${Date.now()}-sub-${i}`,
      title,
      status: initialData?.subTasks?.[i]?.status || ("todo" as const),
      createdAt: initialData?.subTasks?.[i]?.createdAt || new Date().toISOString(),
      // O-008：若 initialData 有 order 保留，新子任務用 i 作 order
      order: initialData?.subTasks?.[i]?.order ?? i,
    }));

    // 區間：未填截止日但有起始日 → 自動把截止日 = 起始日（單日任務）
    // Today 視圖新建時：未填截止日 → 預設為今天（符合 Smart Defaults 原則）
    // A1: NLP 預覽 — 使用者尚未手動設定欄位時，套用 NLP 解析結果
    const { parsedPreview, previewDismissed } = form;
    const finalDueDate =
      form.dueDate ||
      (parsedPreview?.dueDate && !previewDismissed.dueDate ? parsedPreview.dueDate : "") ||
      form.startDate ||
      (currentView === "today" ? new Date().toISOString().split("T")[0] : undefined);
    const finalDueTime =
      form.dueTime ||
      (parsedPreview?.dueTime && !previewDismissed.dueTime ? parsedPreview.dueTime : undefined);
    // priority 預設值是 "none"，若使用者沒從 EisenhowerQuadrantGrid 改過，就套用 NLP 結果
    const finalPriority =
      parsedPreview?.priority && !previewDismissed.priority && form.priority === "none"
        ? parsedPreview.priority
        : form.priority;
    const finalTags =
      form.tags.length > 0
        ? form.tags
        : parsedPreview?.tags && !previewDismissed.tags
          ? parsedPreview.tags
          : form.tags;

    const parsedOutputCount = Number.parseInt(form.outputTargetCount, 10);
    const outputTarget =
      Number.isFinite(parsedOutputCount) && parsedOutputCount > 0
        ? { count: Math.min(999, parsedOutputCount), unit: form.outputTargetUnit.trim() || "項" }
        : undefined;
    const parsedDuration = form.durationMinutes ? Number(form.durationMinutes) : NaN;
    const duration =
      Number.isFinite(parsedDuration) && parsedDuration > 0
        ? Math.min(1440, Math.round(parsedDuration))
        : undefined;

    onSubmit({
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      priority: finalPriority,
      status: form.status,
      startDate: form.startDate || undefined,
      dueDate: finalDueDate,
      dueTime: finalDueTime,
      listId: form.listId,
      tags: finalTags,
      subTasks,
      recurrence,
      attachments: form.attachments,
      outputTarget,
      outputCount: initialData?.outputCount ?? 0,
      durationMinutes: duration,
    });
    toast.success("任務已建立", { duration: 2000 });
    setTimeout(() => onClose(), 400);
  };

  const handleShred = async () => {
    if (!form.title.trim()) {
      form.titleRef.current?.focus();
      return;
    }
    // § B 方案：接回 AI 真路徑
    logEvent("ai_shred", { metadata: { taskTitle: form.title.slice(0, 100) } });
    const result = await aiShredder.shred(form.title);
    if (result && result.length > 0) {
      form.setPreviewSheetOpen(true);
    }
    // error / null result → useAIShredder 內部 toast 處理
  };

  const selectStyle = {
    appearance: "none" as const,
    backgroundImage: `url("${SELECT_ARROW}")`,
    backgroundRepeat: "no-repeat",
    backgroundPosition: "right 10px center",
    backgroundSize: "16px",
    paddingRight: "36px",
  };

  const isEditing = !!initialData;

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.3)", backdropFilter: "blur(4px)" }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="form-title"
        >
          <motion.div
            className="w-full max-w-lg overflow-y-auto rounded-2xl"
            style={{
              background: "var(--surface)",
              boxShadow: "var(--shadow-lg)",
              maxHeight: `calc(100dvh - ${keyboard}px - 32px)`,
            }}
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
          >
            {/* Header */}
            <div
              className="sticky top-0 z-10 flex items-center justify-between px-6 py-5"
              style={{ borderBottom: "1px solid var(--border)" }}
            >
              <h2
                id="form-title"
                className="text-[17px] font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                {isEditing ? "編輯任務" : "新增任務"}
              </h2>
              <button
                onClick={onClose}
                className="p-2 rounded-xl hover:bg-black/5"
                style={{ color: "var(--text-tertiary)" }}
                aria-label="關閉"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <TaskFormTitleSection
                title={form.title}
                setTitle={form.setTitle}
                titleRef={form.titleRef}
                error={form.errors.title}
                isRecording={form.isRecording}
                onVoiceInput={form.handleVoiceInput}
                isEditing={isEditing}
                parsedPreview={form.parsedPreview}
                previewDismissed={form.previewDismissed}
                onDismissPreview={(key) =>
                  form.setPreviewDismissed((prev) => ({ ...prev, [key]: true }))
                }
                formatRelativeDate={form.formatRelativeDate}
                shredder={{
                  loading: aiShredder.loading,
                  error: aiShredder.error,
                  isLimitReached: aiShredder.isLimitReached,
                  remainingCount: aiShredder.remainingCount,
                  dailyLimit: aiShredder.dailyLimit,
                }}
                onShred={handleShred}
                unlimitedShredGhost={unlimitedShredGhost}
              />

              <TaskFormDetailsSection
                description={form.description}
                onChangeDescription={form.setDescription}
                attachments={form.attachments}
                onChangeAttachments={form.setAttachments}
                onDeleteAttachment={onDeleteAttachment}
              />

              <TaskFormListAndPriority
                listId={form.listId}
                onChangeListId={form.setListId}
                lists={lists}
                priority={form.priority}
                onChangePriority={form.setPriority}
                dueDate={form.dueDate}
                selectStyle={selectStyle}
              />

              <TaskFormScheduling
                startDate={form.startDate}
                dueDate={form.dueDate}
                dueTime={form.dueTime}
                outputTargetCount={form.outputTargetCount}
                outputTargetUnit={form.outputTargetUnit}
                durationMinutes={form.durationMinutes}
                resetKey={initialData?.id ?? (isOpen ? "new-open" : "closed")}
                onChangeDates={(nextStart, nextDue) => {
                  form.setStartDate(nextStart);
                  form.setDueDate(nextDue);
                }}
                onClearDates={() => {
                  form.setStartDate("");
                  form.setDueDate("");
                }}
                onChangeDueTime={form.setDueTime}
                onChangeOutputCount={form.setOutputTargetCount}
                onChangeOutputUnit={form.setOutputTargetUnit}
                onChangeDuration={form.setDurationMinutes}
              />

              <TaskFormRecurrence
                recurrenceType={form.recurrenceType}
                setRecurrenceType={form.setRecurrenceType}
                recurrenceInterval={form.recurrenceInterval}
                setRecurrenceInterval={form.setRecurrenceInterval}
                recurrenceDaysOfWeek={form.recurrenceDaysOfWeek}
                setRecurrenceDaysOfWeek={form.setRecurrenceDaysOfWeek}
                recurrenceDayOfMonth={form.recurrenceDayOfMonth}
                setRecurrenceDayOfMonth={form.setRecurrenceDayOfMonth}
                recurrenceWeekOfMonth={form.recurrenceWeekOfMonth}
                setRecurrenceWeekOfMonth={form.setRecurrenceWeekOfMonth}
                recurrenceWeekday={form.recurrenceWeekday}
                setRecurrenceWeekday={form.setRecurrenceWeekday}
                recurrenceEndDate={form.recurrenceEndDate}
                setRecurrenceEndDate={form.setRecurrenceEndDate}
                dueDate={form.dueDate}
              />

              <TaskFormTags
                tagInput={form.tagInput}
                setTagInput={form.setTagInput}
                tags={form.tags}
                setTags={form.setTags}
                tagColors={form.tagColors}
                showSuggestions={form.showSuggestions}
                suggestions={form.suggestions}
                highlightedIndex={form.highlightedIndex}
                setHighlightedIndex={form.setHighlightedIndex}
                setShowSuggestions={form.setShowSuggestions}
                updateTagSuggestions={form.updateTagSuggestions}
                addTag={form.addTag}
                selectSuggestion={form.selectSuggestion}
              />

              <TaskFormSubTasks
                subTaskInputs={form.subTaskInputs}
                setSubTaskInputs={form.setSubTaskInputs}
                subtaskInputRef={form.subtaskInputRef}
                subtaskInputValue={form.subtaskInputValue}
                setSubtaskInputValue={form.setSubtaskInputValue}
                addSubTask={form.addSubTask}
              />

              {/* Status */}
              <div>
                <label
                  className="block mb-2 text-[13px] font-medium"
                  style={{ color: "var(--text-secondary)" }}
                >
                  狀態
                </label>
                <select
                  value={form.status}
                  onChange={(e) => form.setStatus(e.target.value as TaskStatus)}
                  className="input cursor-pointer"
                  style={selectStyle}
                >
                  <option value="todo">待辦</option>
                  <option value="in-progress">進行中</option>
                  <option value="done">已完成</option>
                </select>
              </div>

              {/* Actions */}
              <div
                className="flex justify-end gap-3 pt-3 pb-[calc(60px+env(safe-area-inset-bottom,0px)+12px)]"
                style={{ borderTop: "1px solid var(--border)" }}
              >
                <Button type="button" variant="ghost" onClick={onClose}>
                  取消
                </Button>
                <Button type="submit">{isEditing ? "儲存變更" : "建立任務"}</Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* 假門測試 B 的候補 Modal 已由 ProGhostButton 內嵌渲染（單一來源） */}

      {/* §B 方案：AI 任務拆解預覽 Sheet */}
      <AIShredPreviewSheet
        open={form.previewSheetOpen}
        onClose={() => {
          form.setPreviewSheetOpen(false);
          aiShredder.clearSteps();
        }}
        steps={aiShredder.steps}
        loading={aiShredder.loading}
        canRegenerate={!aiShredder.isLimitReached && !aiShredder.loading}
        remainingHint={`剩餘 ${aiShredder.remainingCount} 次`}
        onRegenerate={async () => {
          if (!form.title.trim()) return;
          await aiShredder.regenerate(form.title);
          // steps 自動更新，Sheet 保持 open
        }}
        onAccept={(steps) => {
          form.setSubTaskInputs(steps);
          form.setPreviewSheetOpen(false);
          aiShredder.clearSteps();
          toast.success(`已加入 ${steps.length} 個步驟`, { duration: 2000 });
        }}
      />
    </AnimatePresence>
  );
}

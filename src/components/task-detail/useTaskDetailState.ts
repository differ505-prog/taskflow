"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Attachment, SubTask, Task } from "@/lib/types";
import { sortSubTasks } from "@/utils/subtaskSort";
import { arrayMove } from "@dnd-kit/sortable";
import { useTaskDetailFields, useTaskDetailChangeTracking } from "./useTaskDetailFields";
import { useTaskDetailDebounce, useSavedIndicator } from "./useTaskDetailDebounce";

export interface UseTaskDetailStateArgs {
  task: Task;
  handleUpdateTask: (taskId: string, updates: Partial<Task>) => void;
  markEditingActivity: (taskId: string) => void;
  reorderSubTasks: (taskId: string, subTasks: SubTask[]) => void;
}

/**
 * useTaskDetailState — 組裝任務詳情面板的所有 local state 與操作
 *
 * 內部拆為三層：
 * - useTaskDetailFields：欄位 local state + 任務切換同步
 * - useTaskDetailDebounce：debounce 自動儲存 + 「已儲存」回饋
 * - 子任務／附件的獨立狀態與操作
 */
export function useTaskDetailState({
  task,
  handleUpdateTask,
  markEditingActivity,
  reorderSubTasks,
}: UseTaskDetailStateArgs) {
  const fields = useTaskDetailFields({ task });

  const [subTasks, setSubTasks] = useState<SubTask[]>(task.subTasks || []);
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [subtaskInputValue, setSubtaskInputValue] = useState("");
  const subtaskInputRef = useRef<HTMLInputElement>(null);
  const [attachments, setAttachments] = useState<Attachment[]>(task.attachments || []);
  const attachmentsRef = useRef<Attachment[]>(attachments);
  attachmentsRef.current = attachments;

  const { showSaved, flashSaved } = useSavedIndicator();

  useTaskDetailDebounce({
    taskId: task.id,
    completedCount: task.recurrence?.completedCount ?? 0,
    fields: {
      title: fields.title,
      description: fields.description,
      priority: fields.priority,
      status: fields.status,
      startDate: fields.startDate,
      dueDate: fields.dueDate,
      dueTime: fields.dueTime,
      outputTargetCount: fields.outputTargetCount,
      outputTargetUnit: fields.outputTargetUnit,
      durationMinutes: fields.durationMinutes,
      listId: fields.listId,
      tags: fields.tags,
      recurrenceType: fields.recurrenceType,
      recurrenceInterval: fields.recurrenceInterval,
      recurrenceDaysOfWeek: fields.recurrenceDaysOfWeek,
      recurrenceDayOfMonth: fields.recurrenceDayOfMonth,
      recurrenceWeekOfMonth: fields.recurrenceWeekOfMonth,
      recurrenceWeekday: fields.recurrenceWeekday,
      recurrenceEndDate: fields.recurrenceEndDate,
    },
    markEditingActivity,
    handleUpdateTask,
    flashSaved,
  });

  const { hasChanges, setHasChanges } = useTaskDetailChangeTracking(fields, task);

  // ── 任務切換時同步子任務／附件 ────────────────────────────
  useEffect(() => {
    setSubTasks(task.subTasks || []);
    setEditingSubId(null);
    const nextAtts = task.attachments || [];
    attachmentsRef.current = nextAtts;
    setAttachments(nextAtts);
    setHasChanges(false);
    // 僅在任務切換時同步（避免每次 render 重置使用者輸入）
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task.id]);

  const handleSave = useCallback(() => {
    const parsedOutputCount = Number.parseInt(fields.outputTargetCount, 10);
    const outputTarget =
      Number.isFinite(parsedOutputCount) && parsedOutputCount > 0
        ? {
            count: Math.min(999, parsedOutputCount),
            unit: fields.outputTargetUnit.trim() || "項",
          }
        : undefined;
    const parsedDuration = Number.parseInt(fields.durationMinutes, 10);
    const duration =
      Number.isFinite(parsedDuration) && parsedDuration > 0
        ? Math.min(1440, parsedDuration)
        : undefined;
    const finalDueDate = fields.dueDate || fields.startDate || undefined;
    handleUpdateTask(task.id, {
      title: fields.title.trim(),
      description: fields.description.trim() || undefined,
      priority: fields.priority,
      status: fields.status,
      startDate: fields.startDate || undefined,
      dueDate: finalDueDate,
      dueTime: fields.dueTime || undefined,
      outputTarget,
      outputCount: task.outputCount ?? 0,
      durationMinutes: duration,
      listId: fields.listId,
      tags: fields.tags,
      subTasks,
      attachments,
    });
    setHasChanges(false);
  }, [
    task.id,
    task.outputCount,
    handleUpdateTask,
    fields,
    subTasks,
    attachments,
    setHasChanges,
  ]);

  // §A 9.1 方案:一鍵清除任務日期(startDate + dueDate)
  // - 直接呼叫 updateTask 跳過 handleSave,因為編輯器 state 可能跟 task 不一致(§23 sync 對齊)
  // - 同步清 local state,避免 hasChanges 殘留誤觸發未儲存提示
  // - 不影響 dueTime / status / listId / priority(只清日期)
  const handleClearDate = useCallback(() => {
    handleUpdateTask(task.id, { startDate: undefined, dueDate: undefined });
    fields.setStartDate("");
    fields.setDueDate("");
    setHasChanges(false);
  }, [task.id, handleUpdateTask, fields, setHasChanges]);

  const addSubTask = useCallback(() => {
    const t = subtaskInputValue.trim();
    if (!t) return;
    const newSub: SubTask = {
      id: `${Date.now()}-sub`,
      title: t,
      status: "todo" as const,
      createdAt: new Date().toISOString(),
      // O-008:新子任務 order = 既有長度(append 在最尾端)
      order: subTasks.length,
    };
    const updated: SubTask[] = [...subTasks, newSub];
    setSubTasks(updated);
    handleUpdateTask(task.id, { subTasks: updated });
    setSubtaskInputValue("");
  }, [subtaskInputValue, subTasks, handleUpdateTask, task.id]);

  const toggleSubTask = useCallback(
    (subId: string) => {
      const updated: SubTask[] = subTasks.map((s) =>
        s.id === subId ? { ...s, status: s.status === "done" ? "todo" : "done" } : s,
      );
      setSubTasks(updated);
      // 自動儲存勾選狀態變更
      handleUpdateTask(task.id, { subTasks: updated });
    },
    [subTasks, handleUpdateTask, task.id],
  );

  const deleteSubTask = useCallback(
    (subId: string) => {
      const updated: SubTask[] = subTasks.filter((s) => s.id !== subId);
      setSubTasks(updated);
      // 自動儲存刪除變更
      handleUpdateTask(task.id, { subTasks: updated });
    },
    [subTasks, handleUpdateTask, task.id],
  );

  const commitEditSubTask = useCallback(
    (subId: string, rawTitle: string) => {
      const title = rawTitle.trim();
      if (!title) {
        // 空字串視為刪除
        deleteSubTask(subId);
        setEditingSubId(null);
        return;
      }
      const updated: SubTask[] = subTasks.map((s) => (s.id === subId ? { ...s, title } : s));
      setSubTasks(updated);
      handleUpdateTask(task.id, { subTasks: updated });
      setEditingSubId(null);
    },
    [subTasks, handleUpdateTask, task.id, deleteSubTask],
  );

  const handleSubTaskDragEnd = useCallback(
    (event: { active: { id: string | number }; over: { id: string | number } | null }) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      const sorted = sortSubTasks(subTasks);
      const todoSubs = sorted.filter((s) => s.status !== "done");
      const oldIndex = todoSubs.findIndex((s) => s.id === active.id);
      const newIndex = todoSubs.findIndex((s) => s.id === over.id);
      if (oldIndex < 0 || newIndex < 0) return;
      const nextTodo = arrayMove(todoSubs, oldIndex, newIndex);
      // 樂觀更新本地 state(與 reorderTasks 同模式)
      const doneSubs = subTasks.filter((s) => s.status === "done");
      const renumberedTodo = nextTodo.map((s, idx) => ({ ...s, order: idx }));
      setSubTasks([...renumberedTodo, ...doneSubs]);
      reorderSubTasks(task.id, nextTodo);
    },
    [subTasks, reorderSubTasks, task.id],
  );

  return {
    ...fields,
    subTasks,
    setSubTasks,
    editingSubId,
    setEditingSubId,
    subtaskInputValue,
    setSubtaskInputValue,
    subtaskInputRef,
    attachments,
    setAttachments,
    attachmentsRef,
    hasChanges,
    setHasChanges,
    showSaved,
    flashSaved,
    handleSave,
    handleClearDate,
    addSubTask,
    toggleSubTask,
    deleteSubTask,
    commitEditSubTask,
    handleSubTaskDragEnd,
  };
}

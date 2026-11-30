"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Priority, Recurrence, Task, TaskStatus } from "@/lib/types";
import { useDebouncedField } from "@/hooks/useDebouncedField";
import { DEBOUNCE_MS } from "./constants";

export interface TaskDetailSnapshot {
  title: string;
  description: string;
  priority: Priority;
  status: TaskStatus;
  startDate: string;
  dueDate: string;
  dueTime: string;
  outputTargetCount: string;
  outputTargetUnit: string;
  durationMinutes: string;
  listId: string | undefined;
  tags: string[];
  recurrenceType: string;
  recurrenceInterval: number;
  recurrenceDaysOfWeek: number[];
  recurrenceDayOfMonth: number | undefined;
  recurrenceWeekOfMonth: 1 | 2 | 3 | 4 | -1 | undefined;
  recurrenceWeekday: number | undefined;
  recurrenceEndDate: string;
}

export interface UseTaskDetailDebounceArgs {
  taskId: string;
  completedCount: number;
  fields: TaskDetailSnapshot;
  markEditingActivity: (taskId: string) => void;
  handleUpdateTask: (taskId: string, updates: Partial<Task>) => void;
  flashSaved: () => void;
}

/**
 * useTaskDetailDebounce — 任務詳情面板欄位的 debounce 自動儲存機制
 *
 * - 每次 render 把最新 snapshot push 進 ref（避免 debounce closure 抓舊值）
 * - 任一欄位變動 → bump version → 300ms 靜默後一次性寫入整個 task
 */
export function useTaskDetailDebounce({
  taskId,
  completedCount,
  fields,
  markEditingActivity,
  handleUpdateTask,
  flashSaved,
}: UseTaskDetailDebounceArgs) {
  const snapshotRef = useRef<TaskDetailSnapshot>(fields);
  const debouncedVersionRef = useRef(0);
  const lastWrittenVersionRef = useRef(0);

  // 每次 render 把最新 snapshot push 進 ref
  useEffect(() => {
    snapshotRef.current = fields;
  });

  // 統一追蹤多個欄位：每個欄位 debounce 後，都會 bump version
  // 同時呼叫 markEditingActivity 重置 30 秒「正在編輯」保護窗
  const bumpDebounced = useCallback(() => {
    debouncedVersionRef.current += 1;
    markEditingActivity(taskId);
  }, [markEditingActivity, taskId]);

  // 主 debouncer：等 300ms 安靜後，一次性寫入整個 task snapshot
  useEffect(() => {
    if (debouncedVersionRef.current === lastWrittenVersionRef.current) return;
    const timer = setTimeout(() => {
      const snap = snapshotRef.current;
      const v = debouncedVersionRef.current;
      if (v === lastWrittenVersionRef.current) return; // 期間又改了，再等下一輪
      lastWrittenVersionRef.current = v;

      const recurrence: Recurrence | undefined =
        snap.recurrenceType !== "none"
          ? {
              pattern: snap.recurrenceType as Recurrence["pattern"],
              interval: snap.recurrenceInterval,
              completedCount,
              daysOfWeek:
                snap.recurrenceType === "weekly" ? snap.recurrenceDaysOfWeek : undefined,
              dayOfMonth:
                snap.recurrenceType === "monthly" && snap.recurrenceWeekOfMonth === undefined
                  ? snap.recurrenceDayOfMonth
                  : undefined,
              weekOfMonth:
                snap.recurrenceType === "monthly" ? snap.recurrenceWeekOfMonth : undefined,
              weekday: snap.recurrenceType === "monthly" ? snap.recurrenceWeekday : undefined,
              endDate: snap.recurrenceEndDate || undefined,
            }
          : undefined;
      const finalDueDate = snap.dueDate || snap.startDate || undefined;
      const snapOutputNum = Number.parseInt(snap.outputTargetCount, 10);
      const snapOutputTarget =
        Number.isFinite(snapOutputNum) && snapOutputNum > 0
          ? {
              count: Math.min(999, snapOutputNum),
              unit: snap.outputTargetUnit.trim() || "項",
            }
          : undefined;
      const snapDurationNum = Number.parseInt(snap.durationMinutes, 10);
      const snapDuration =
        Number.isFinite(snapDurationNum) && snapDurationNum > 0
          ? Math.min(1440, snapDurationNum)
          : undefined;

      handleUpdateTask(taskId, {
        title: snap.title.trim(),
        description: snap.description.trim() || undefined,
        priority: snap.priority,
        status: snap.status,
        startDate: snap.startDate || undefined,
        dueDate: finalDueDate,
        dueTime: snap.dueTime || undefined,
        outputTarget: snapOutputTarget,
        durationMinutes: snapDuration,
        listId: snap.listId,
        tags: snap.tags,
        recurrence,
      });
      // UX-1: 寫入完成後閃一下「已儲存」
      flashSaved();
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }); // 故意不寫 dependency：每次 render 都跑，內部 ref 自管理

  // 為所有可 debounce 的欄位掛上 useDebouncedField，每個都呼叫 bumpDebounced
  useDebouncedField({ value: fields.title, onCommit: bumpDebounced, delay: DEBOUNCE_MS });
  useDebouncedField({ value: fields.description, onCommit: bumpDebounced, delay: DEBOUNCE_MS });
  useDebouncedField({ value: fields.priority, onCommit: bumpDebounced, delay: DEBOUNCE_MS });
  useDebouncedField({ value: fields.status, onCommit: bumpDebounced, delay: DEBOUNCE_MS });
  useDebouncedField({ value: fields.startDate, onCommit: bumpDebounced, delay: DEBOUNCE_MS });
  useDebouncedField({ value: fields.dueDate, onCommit: bumpDebounced, delay: DEBOUNCE_MS });
  useDebouncedField({ value: fields.dueTime, onCommit: bumpDebounced, delay: DEBOUNCE_MS });
  useDebouncedField({
    value: fields.outputTargetCount,
    onCommit: bumpDebounced,
    delay: DEBOUNCE_MS,
  });
  useDebouncedField({
    value: fields.outputTargetUnit,
    onCommit: bumpDebounced,
    delay: DEBOUNCE_MS,
  });
  useDebouncedField({
    value: fields.durationMinutes,
    onCommit: bumpDebounced,
    delay: DEBOUNCE_MS,
  });
  useDebouncedField({ value: fields.listId, onCommit: bumpDebounced, delay: DEBOUNCE_MS });
  useDebouncedField({ value: fields.tags, onCommit: bumpDebounced, delay: DEBOUNCE_MS });
  useDebouncedField({
    value: fields.recurrenceType,
    onCommit: bumpDebounced,
    delay: DEBOUNCE_MS,
  });
  useDebouncedField({
    value: fields.recurrenceInterval,
    onCommit: bumpDebounced,
    delay: DEBOUNCE_MS,
  });
  useDebouncedField({
    value: fields.recurrenceDaysOfWeek,
    onCommit: bumpDebounced,
    delay: DEBOUNCE_MS,
  });
  useDebouncedField({
    value: fields.recurrenceDayOfMonth,
    onCommit: bumpDebounced,
    delay: DEBOUNCE_MS,
  });
  useDebouncedField({
    value: fields.recurrenceWeekOfMonth,
    onCommit: bumpDebounced,
    delay: DEBOUNCE_MS,
  });
  useDebouncedField({
    value: fields.recurrenceWeekday,
    onCommit: bumpDebounced,
    delay: DEBOUNCE_MS,
  });
  useDebouncedField({
    value: fields.recurrenceEndDate,
    onCommit: bumpDebounced,
    delay: DEBOUNCE_MS,
  });
}

/**
 * useSavedIndicator — 「已儲存」閃示提示（UX-1）
 */
export function useSavedIndicator(): {
  showSaved: boolean;
  flashSaved: () => void;
  savedTimerRef: React.RefObject<ReturnType<typeof setTimeout> | null>;
} {
  const [showSaved, setShowSaved] = useState(false);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flashSaved = useCallback(() => {
    setShowSaved(true);
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    savedTimerRef.current = setTimeout(() => {
      setShowSaved(false);
    }, 1500);
  }, []);

  return { showSaved, flashSaved, savedTimerRef };
}

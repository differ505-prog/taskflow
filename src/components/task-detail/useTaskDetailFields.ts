"use client";

import { useCallback, useEffect, useState } from "react";
import type { Priority, TaskStatus } from "@/lib/types";

export interface TaskDetailFieldState {
  title: string;
  setTitle: (v: string) => void;
  description: string;
  setDescription: (v: string) => void;
  isDescExpanded: boolean;
  setIsDescExpanded: (v: boolean) => void;
  isEditingDesc: boolean;
  setIsEditingDesc: (v: boolean) => void;
  priority: Priority;
  setPriority: (v: Priority) => void;
  status: TaskStatus;
  setStatus: (v: TaskStatus) => void;
  startDate: string;
  setStartDate: (v: string) => void;
  dueDate: string;
  setDueDate: (v: string) => void;
  dueTime: string;
  setDueTime: (v: string) => void;
  outputTargetCount: string;
  setOutputTargetCount: (v: string) => void;
  outputTargetUnit: string;
  setOutputTargetUnit: (v: string) => void;
  durationMinutes: string;
  setDurationMinutes: (v: string) => void;
  listId: string | undefined;
  setListId: (v: string | undefined) => void;
  tags: string[];
  setTags: (v: string[]) => void;
  recurrenceType: string;
  setRecurrenceType: (v: string) => void;
  recurrenceInterval: number;
  setRecurrenceInterval: (v: number) => void;
  recurrenceDaysOfWeek: number[];
  setRecurrenceDaysOfWeek: (v: number[]) => void;
  recurrenceDayOfMonth: number | undefined;
  setRecurrenceDayOfMonth: (v: number | undefined) => void;
  recurrenceWeekOfMonth: 1 | 2 | 3 | 4 | -1 | undefined;
  setRecurrenceWeekOfMonth: (v: 1 | 2 | 3 | 4 | -1 | undefined) => void;
  recurrenceWeekday: number | undefined;
  setRecurrenceWeekday: (v: number | undefined) => void;
  recurrenceEndDate: string;
  setRecurrenceEndDate: (v: string) => void;
  /** 任務切換時把 server snapshot 同步回本地欄位 */
  syncLocalState: () => void;
}

export interface UseTaskDetailFieldsArgs {
  task: {
    id: string;
    title: string;
    description?: string;
    priority: Priority;
    status: TaskStatus;
    startDate?: string;
    dueDate?: string;
    dueTime?: string;
    outputTarget?: { count: number; unit: string };
    durationMinutes?: number;
    listId?: string;
    tags?: string[];
    recurrence?: {
      pattern?: string;
      interval?: number;
      daysOfWeek?: number[];
      dayOfMonth?: number;
      weekOfMonth?: 1 | 2 | 3 | 4 | -1;
      weekday?: number;
      endDate?: string;
    };
  };
}

/**
 * useTaskDetailFields — 任務詳情面板的欄位 local state 與任務切換同步
 */
export function useTaskDetailFields({ task }: UseTaskDetailFieldsArgs): TaskDetailFieldState {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description || "");
  const [isDescExpanded, setIsDescExpanded] = useState(false);
  const [isEditingDesc, setIsEditingDesc] = useState(false);
  const [priority, setPriority] = useState<Priority>(task.priority);
  const [status, setStatus] = useState<TaskStatus>(task.status);
  const [startDate, setStartDate] = useState(task.startDate || "");
  const [dueDate, setDueDate] = useState(task.dueDate || "");
  const [dueTime, setDueTime] = useState(task.dueTime || "");
  const [outputTargetCount, setOutputTargetCount] = useState(
    task.outputTarget ? String(task.outputTarget.count) : "",
  );
  const [outputTargetUnit, setOutputTargetUnit] = useState(task.outputTarget?.unit || "");
  const [durationMinutes, setDurationMinutes] = useState(
    task.durationMinutes ? String(task.durationMinutes) : "",
  );
  const [listId, setListId] = useState<string | undefined>(task.listId);
  const [tags, setTags] = useState<string[]>(task.tags || []);
  const [recurrenceType, setRecurrenceType] = useState(task.recurrence?.pattern || "none");
  const [recurrenceInterval, setRecurrenceInterval] = useState(task.recurrence?.interval || 1);
  const [recurrenceDaysOfWeek, setRecurrenceDaysOfWeek] = useState<number[]>(
    task.recurrence?.daysOfWeek || [],
  );
  const [recurrenceDayOfMonth, setRecurrenceDayOfMonth] = useState<number | undefined>(
    task.recurrence?.dayOfMonth,
  );
  const [recurrenceWeekOfMonth, setRecurrenceWeekOfMonth] = useState<
    1 | 2 | 3 | 4 | -1 | undefined
  >(task.recurrence?.weekOfMonth);
  const [recurrenceWeekday, setRecurrenceWeekday] = useState<number | undefined>(
    task.recurrence?.weekday,
  );
  const [recurrenceEndDate, setRecurrenceEndDate] = useState(task.recurrence?.endDate || "");

  /** 任務切換時把 server snapshot 同步回本地欄位 */
  const syncLocalState = useCallback(() => {
    setTitle(task.title);
    setDescription(task.description || "");
    setIsDescExpanded(false);
    setPriority(task.priority);
    setStatus(task.status);
    setStartDate(task.startDate || "");
    setDueDate(task.dueDate || "");
    setDueTime(task.dueTime || "");
    setOutputTargetCount(task.outputTarget ? String(task.outputTarget.count) : "");
    setOutputTargetUnit(task.outputTarget?.unit || "");
    setDurationMinutes(task.durationMinutes ? String(task.durationMinutes) : "");
    setListId(task.listId);
    setTags(task.tags || []);
    setRecurrenceType(task.recurrence?.pattern || "none");
    setRecurrenceInterval(task.recurrence?.interval || 1);
    setRecurrenceDaysOfWeek(task.recurrence?.daysOfWeek || []);
    setRecurrenceDayOfMonth(task.recurrence?.dayOfMonth);
    setRecurrenceWeekOfMonth(task.recurrence?.weekOfMonth);
    setRecurrenceWeekday(task.recurrence?.weekday);
    setRecurrenceEndDate(task.recurrence?.endDate || "");
    setIsEditingDesc(false);
  }, [task]);

  return {
    title,
    setTitle,
    description,
    setDescription,
    isDescExpanded,
    setIsDescExpanded,
    isEditingDesc,
    setIsEditingDesc,
    priority,
    setPriority,
    status,
    setStatus,
    startDate,
    setStartDate,
    dueDate,
    setDueDate,
    dueTime,
    setDueTime,
    outputTargetCount,
    setOutputTargetCount,
    outputTargetUnit,
    setOutputTargetUnit,
    durationMinutes,
    setDurationMinutes,
    listId,
    setListId,
    tags,
    setTags,
    recurrenceType,
    setRecurrenceType,
    recurrenceInterval,
    setRecurrenceInterval,
    recurrenceDaysOfWeek,
    setRecurrenceDaysOfWeek,
    recurrenceDayOfMonth,
    setRecurrenceDayOfMonth,
    recurrenceWeekOfMonth,
    setRecurrenceWeekOfMonth,
    recurrenceWeekday,
    setRecurrenceWeekday,
    recurrenceEndDate,
    setRecurrenceEndDate,
    syncLocalState,
  };
}

/**
 * useTaskDetailChangeTracking — 追蹤是否有未儲存變更
 */
export function useTaskDetailChangeTracking(
  fields: TaskDetailFieldState,
  task: {
    title: string;
    description?: string;
    priority: Priority;
    status: TaskStatus;
    startDate?: string;
    dueDate?: string;
    dueTime?: string;
    outputTarget?: { count: number; unit: string };
    durationMinutes?: number;
    listId?: string;
    tags?: string[];
    recurrence?: {
      pattern?: string;
      interval?: number;
      daysOfWeek?: number[];
      dayOfMonth?: number;
      weekOfMonth?: 1 | 2 | 3 | 4 | -1;
      weekday?: number;
      endDate?: string;
    };
    subTasks?: unknown[];
    attachments?: unknown[];
  },
): { hasChanges: boolean; setHasChanges: (v: boolean) => void } {
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    const changed =
      fields.title !== task.title ||
      fields.description !== (task.description || "") ||
      fields.priority !== task.priority ||
      fields.status !== task.status ||
      fields.startDate !== (task.startDate || "") ||
      fields.dueDate !== (task.dueDate || "") ||
      fields.dueTime !== (task.dueTime || "") ||
      fields.outputTargetCount !== (task.outputTarget ? String(task.outputTarget.count) : "") ||
      fields.outputTargetUnit !== (task.outputTarget?.unit || "") ||
      fields.durationMinutes !== (task.durationMinutes ? String(task.durationMinutes) : "") ||
      fields.listId !== task.listId ||
      JSON.stringify(fields.tags) !== JSON.stringify(task.tags) ||
      fields.recurrenceType !== (task.recurrence?.pattern || "none") ||
      fields.recurrenceInterval !== (task.recurrence?.interval || 1) ||
      JSON.stringify(fields.recurrenceDaysOfWeek) !==
        JSON.stringify(task.recurrence?.daysOfWeek || []) ||
      fields.recurrenceDayOfMonth !== task.recurrence?.dayOfMonth ||
      fields.recurrenceWeekOfMonth !== task.recurrence?.weekOfMonth ||
      fields.recurrenceWeekday !== task.recurrence?.weekday ||
      fields.recurrenceEndDate !== (task.recurrence?.endDate || "");
    setHasChanges(changed);
  }, [fields, task]);

  return { hasChanges, setHasChanges };
}

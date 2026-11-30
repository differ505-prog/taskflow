"use client";

import { useMemo } from "react";
import type { AppView, Task, TaskList } from "@/lib/types";
import type { SharedListData } from "@/lib/storage";
import { getLocalToday } from "@/lib/dateUtils";
import { getTasksViewFocusSummary } from "@/lib/pomodoroHelpers";

export interface UseAppShellSummaryArgs {
  currentView: AppView;
  currentSharedListId: string | undefined;
  currentListId: string | undefined;
  lists: TaskList[];
  sharedLists: Record<string, SharedListData>;
  tasks: Task[];
  filteredTasks: Task[];
  sharedFilteredTasks: Task[];
  selectedTaskId: string | null;
}

/**
 * useAppShellSummary — 應用外殼的頁頭小計與衍生摘要
 */
export function useAppShellSummary({
  currentView,
  currentSharedListId,
  currentListId,
  lists,
  sharedLists,
  tasks,
  filteredTasks,
  sharedFilteredTasks,
  selectedTaskId,
}: UseAppShellSummaryArgs) {
  /** 任務頁頭小計：今日專注 + 歷史累計 */
  const focusSummary = useMemo(
    () =>
      getTasksViewFocusSummary(
        currentSharedListId ? sharedFilteredTasks : filteredTasks,
        getLocalToday(),
      ),
    [currentSharedListId, sharedFilteredTasks, filteredTasks],
  );

  const stats = useMemo(() => {
    const todayStr = getLocalToday();
    return {
      total: tasks.filter((t) => !t.isArchived).length,
      today: tasks.filter((t) => {
        if (!t.dueDate || t.isArchived || t.status === "done") return false;
        return t.dueDate === todayStr || t.dueDate < todayStr;
      }).length,
      overdue: tasks.filter((t) => {
        if (!t.dueDate || t.isArchived || t.status === "done") return false;
        return t.dueDate < todayStr;
      }).length,
    };
  }, [tasks]);

  const currentListName = currentSharedListId
    ? sharedLists[currentSharedListId]?.list.name
    : currentListId
      ? lists.find((l) => l.id === currentListId)?.name
      : undefined;

  const selectedTask = selectedTaskId
    ? currentSharedListId
      ? (sharedLists[currentSharedListId]?.tasks.find((t) => t.id === selectedTaskId) ?? null)
      : (tasks.find((t) => t.id === selectedTaskId) ?? null)
    : null;

  return { focusSummary, stats, currentListName, selectedTask };
}

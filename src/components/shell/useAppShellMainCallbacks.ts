"use client";

import type { Priority, Task } from "@/lib/types";

interface UseAppShellMainCallbacksArgs {
  currentSharedListId: string | undefined;
  sharedFilteredTasks: Task[];
  setInboxScheduledExpanded: (open: boolean) => void;
  setCompletedExpanded: (open: boolean) => void;
  setOverdueExpanded: (open: boolean) => void;
  updateSharedTask: (sharedListId: string, taskId: string, patch: Partial<Task>) => void;
  deleteSharedTask: (sharedListId: string, taskId: string) => void;
}

function persistCollapsedPref(key: string, open: boolean) {
  try {
    localStorage.setItem(key, String(!open));
  } catch {
    // localStorage 不可用時靜默略過
  }
}

/**
 * useAppShellMainCallbacks — 集中 AppShellMainContent 的折疊偏好寫入與共用清單任務回呼
 */
export function useAppShellMainCallbacks({
  currentSharedListId,
  sharedFilteredTasks,
  setInboxScheduledExpanded,
  setCompletedExpanded,
  setOverdueExpanded,
  updateSharedTask,
  deleteSharedTask,
}: UseAppShellMainCallbacksArgs) {
  const onScheduledExpandedChange = (open: boolean) => {
    setInboxScheduledExpanded(open);
    persistCollapsedPref("inbox-scheduled-collapsed", open);
  };

  const onCompletedExpandedChange = (open: boolean) => {
    setCompletedExpanded(open);
    persistCollapsedPref("completed-collapsed", open);
  };

  const onOverdueExpandedChange = (open: boolean) => {
    setOverdueExpanded(open);
    persistCollapsedPref("overdue-collapsed", open);
  };

  const onSharedToggleStatus = (id: string) => {
    if (!currentSharedListId) return;
    const isDone = sharedFilteredTasks.find((t) => t.id === id)?.status === "done";
    updateSharedTask(currentSharedListId, id, { status: isDone ? "todo" : "done" });
  };

  const onSharedDelete = (id: string) => {
    if (!currentSharedListId) return;
    deleteSharedTask(currentSharedListId, id);
  };

  const onSharedArchive = (id: string) => {
    if (!currentSharedListId) return;
    updateSharedTask(currentSharedListId, id, { isArchived: true });
  };

  const onSharedUpdatePriority = (id: string, p: Priority) => {
    if (!currentSharedListId) return;
    updateSharedTask(currentSharedListId, id, { priority: p });
  };

  const onSharedUpdateTags = (id: string, tags: string[]) => {
    if (!currentSharedListId) return;
    updateSharedTask(currentSharedListId, id, { tags });
  };

  return {
    onScheduledExpandedChange,
    onCompletedExpandedChange,
    onOverdueExpandedChange,
    onSharedToggleStatus,
    onSharedDelete,
    onSharedArchive,
    onSharedUpdatePriority,
    onSharedUpdateTags,
  };
}

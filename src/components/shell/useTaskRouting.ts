"use client";

import { useCallback } from "react";
import type { Task, TaskList } from "@/lib/types";
import type { SharedListData } from "@/lib/storage";
import { buildDeclineUpdates, DECLINE_PP } from "@/hooks/useDeclineTask";
import { toast } from "sonner";
import { useProgressStatus } from "@/hooks/useProgressStatus";

export interface UseTaskRoutingArgs {
  activeTasks: Task[];
  completedTasks: Task[];
  sharedLists: Record<string, SharedListData>;
  lists: TaskList[];
  updateTask: (taskId: string, updates: Partial<Task>) => void;
  updateSharedTask: (sharedListId: string, taskId: string, updates: Partial<Task>) => void;
  deleteTask: (taskId: string) => void;
  deleteSharedTask: (sharedListId: string, taskId: string) => void;
  completeTask: (taskId: string) => void;
  toggleSubTask: (taskId: string, subId: string) => void;
}

export interface TaskRouting {
  resolveSharedId: (task: Task) => string | undefined;
  routeUpdateTask: (taskId: string, updates: Partial<Task>) => void;
  routeCompleteTask: (taskId: string) => void;
  routeDeleteTask: (taskId: string) => void;
  routeDeclineTask: (taskId: string) => void;
  routeToggleSubTask: (taskId: string, subId: string) => void;
}

/**
 * useTaskRouting — 個人／共用任務的寫入路由統一處理
 *
 * getFilteredTasks() 會把共用任務的 listId 映射為「本地清單 id」，
 * 而 sharedLists 是以「sharedId」為 key 的，故 sharedLists[task.listId] 恆為 undefined，
 * 導致共用任務的完成/更新/刪除誤掉進個人流程而靜默失敗。
 * 此 hook 統一把 task.listId 解析回真正的 sharedId。
 */
export function useTaskRouting({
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
}: UseTaskRoutingArgs): TaskRouting {
  // 🛡️ 勇敢說不 — 守住注意力的正向獎勵
  const { addPp } = useProgressStatus();

  const resolveSharedId = useCallback(
    (task: Task): string | undefined => {
      if (!task.listId) return undefined;
      if (sharedLists[task.listId]) return task.listId;
      const localList = lists.find((l) => l.id === task.listId);
      if (localList?.sharedId && sharedLists[localList.sharedId]) return localList.sharedId;
      return undefined;
    },
    [sharedLists, lists],
  );

  const findTask = useCallback(
    (taskId: string) =>
      [...activeTasks, ...completedTasks].find((t) => t.id === taskId),
    [activeTasks, completedTasks],
  );

  const routeUpdateTask = useCallback(
    (taskId: string, updates: Partial<Task>) => {
      const task = findTask(taskId);
      if (!task) return;
      const sharedId = resolveSharedId(task);
      if (sharedId) {
        updateSharedTask(sharedId, taskId, updates);
      } else {
        updateTask(taskId, updates);
      }
    },
    [findTask, resolveSharedId, updateSharedTask, updateTask],
  );

  const routeCompleteTask = useCallback(
    (taskId: string) => {
      const task = findTask(taskId);
      if (!task) {
        import("sonner").then((m) => m.toast.error("找不到該任務 (routeCompleteTask)"));
        return;
      }
      const sharedId = resolveSharedId(task);
      if (sharedId) {
        const nextDone = task.status !== "done";
        updateSharedTask(sharedId, taskId, {
          status: nextDone ? "done" : "todo",
          completedAt: nextDone ? new Date().toISOString() : undefined,
        });
        if (nextDone) {
          import("@/lib/confetti").then((m) => {
            m.fireTaskDoneConfetti(null);
            m.playTaskDoneSound();
          });
        }
      } else {
        completeTask(taskId);
      }
    },
    [findTask, resolveSharedId, updateSharedTask, completeTask],
  );

  const routeDeleteTask = useCallback(
    (taskId: string) => {
      const task = findTask(taskId);
      if (!task) return;
      const sharedId = resolveSharedId(task);
      if (sharedId) {
        deleteSharedTask(sharedId, taskId);
      } else {
        deleteTask(taskId);
      }
    },
    [findTask, resolveSharedId, deleteSharedTask, deleteTask],
  );

  const routeDeclineTask = useCallback(
    (taskId: string) => {
      const task = findTask(taskId);
      if (!task) return;
      const sharedId = resolveSharedId(task);
      const updates = buildDeclineUpdates(task);
      if (sharedId) {
        updateSharedTask(sharedId, taskId, updates);
      } else {
        updateTask(taskId, updates);
      }
      addPp(DECLINE_PP);
      toast.success("已守住注意力，送進封存 ✓");
    },
    [findTask, resolveSharedId, updateSharedTask, updateTask, addPp],
  );

  const routeToggleSubTask = useCallback(
    (taskId: string, subId: string) => {
      const task = findTask(taskId);
      if (!task) return;
      const sharedId = resolveSharedId(task);
      if (sharedId) {
        const sub = task.subTasks?.find((s) => s.id === subId);
        if (!sub) return;
        const updatedSubtasks = task.subTasks!.map((s) =>
          s.id === subId
            ? { ...s, status: s.status === "done" ? ("todo" as const) : ("done" as const) }
            : s,
        );
        updateSharedTask(sharedId, taskId, { subTasks: updatedSubtasks });
      } else {
        toggleSubTask(taskId, subId);
      }
    },
    [findTask, resolveSharedId, updateSharedTask, toggleSubTask],
  );

  return {
    resolveSharedId,
    routeUpdateTask,
    routeCompleteTask,
    routeDeleteTask,
    routeDeclineTask,
    routeToggleSubTask,
  };
}

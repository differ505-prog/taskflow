"use client";

import { useCallback, useEffect, useState } from "react";
import type { Task, TaskList } from "@/lib/types";
import { logger } from "@/lib/logger";

export interface UseTaskDetailRoutingArgs {
  task: Task;
  lists: TaskList[];
  sharedLists: Record<string, { tasks: Task[] }>;
  updateTask: (taskId: string, updates: Partial<Task>) => void;
  updateSharedTask: (sharedListId: string, taskId: string, updates: Partial<Task>) => void;
  deleteTask: (taskId: string) => void;
  deleteSharedTask: (sharedListId: string, taskId: string) => void;
}

export interface TaskDetailRouting {
  /** 依 local state 判斷的目前共享清單 ID（null = 不在共享清單） */
  currentSharedListId: string | null;
  /** 統一的任務更新入口（自動處理個人／共享路由） */
  handleUpdateTask: (taskId: string, updates: Partial<Task>) => void;
  /** 統一的任務刪除入口 */
  handleDeleteTask: (taskId: string) => void;
  /** 同步 local listId（搬遷共享清單後需更新） */
  setRouteListId: (listId: string | undefined) => void;
}

/**
 * useTaskDetailRouting — 任務詳情面板的個人／共享清單路由判斷
 *
 * §BUG-FIX: 用 local `listId` state 而非閉包的 `task.listId`，確保 moveTaskToShared 後
 * 父層還沒重渲染時，routing 一樣正確走 updateSharedTask（不走 updateTask）。
 */
export function useTaskDetailRouting({
  task,
  lists,
  sharedLists,
  updateTask,
  updateSharedTask,
  deleteTask,
  deleteSharedTask,
}: UseTaskDetailRoutingArgs): TaskDetailRouting {
  const [routeListId, setRouteListId] = useState<string | undefined>(task.listId);

  useEffect(() => {
    setRouteListId(task.listId);
  }, [task.id, task.listId]);

  const currentListIdForRoute = routeListId ?? task.listId;
  const currentListForRoute = lists.find((l) => l.id === currentListIdForRoute);
  const currentSharedListId = currentListForRoute?.sharedId ?? null;

  const handleUpdateTask = useCallback(
    (taskId: string, updates: Partial<Task>) => {
      const targetListId = updates.listId ?? currentListIdForRoute;
      const targetList = lists.find((l) => l.id === targetListId);
      const targetSharedListId = targetList?.sharedId ?? null;
      const existingInShared = targetSharedListId
        ? sharedLists[targetSharedListId]?.tasks.some((t) => t.id === taskId)
        : false;

      if (process.env.NODE_ENV === "development") {
        const prevList = lists.find((l) => l.id === currentListIdForRoute);
        const prevSharedId = prevList?.sharedId ?? null;
        if (updates.listId !== undefined && updates.listId !== currentListIdForRoute) {
          console.info(
            `[TaskDetailPanel] listId migration: task=${taskId} prev=${currentListIdForRoute ?? "(none)"} next=${updates.listId} prevShared=${prevSharedId ?? "(none)"} nextShared=${targetSharedListId ?? "(none)"} route=${(!existingInShared && targetSharedListId) ? "updateTask(migration)" : targetSharedListId ? "updateSharedTask" : "updateTask"}`,
          );
        }
      }

      // 任務目前在共享清單中（從本地 state 判斷）→ 直接寫 shared snapshot
      if (currentSharedListId) {
        updateSharedTask(currentSharedListId, taskId, updates);
        return;
      }
      // 以下：任務不在共享清單中的路由
      if (targetSharedListId) {
        if (!existingInShared && currentListIdForRoute !== targetListId) {
          logger
            .ns("TaskDetailPanel")
            .warn(
              "§DEFENSIVE: task not in shared list yet. Routing to updateTask to handle personal→shared migration properly.",
              { taskId, targetSharedListId },
            );
          updateTask(taskId, updates);
        } else {
          updateSharedTask(targetSharedListId, taskId, updates);
        }
      } else {
        updateTask(taskId, updates);
      }
    },
    [currentListIdForRoute, currentSharedListId, sharedLists, updateSharedTask, updateTask, lists],
  );

  const handleDeleteTask = useCallback(
    (taskId: string) => {
      // §BUG-FIX: 用 local `listId` state，確保刪除路由正確（moveTaskToShared 後 sharedListIdFromProp 已過時）
      if (currentSharedListId) {
        deleteSharedTask(currentSharedListId, taskId);
      } else {
        deleteTask(taskId);
      }
    },
    [currentSharedListId, deleteSharedTask, deleteTask],
  );

  return {
    currentSharedListId,
    handleUpdateTask,
    handleDeleteTask,
    setRouteListId,
  };
}

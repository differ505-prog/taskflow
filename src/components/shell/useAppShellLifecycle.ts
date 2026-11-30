"use client";

import { useEffect, type RefObject } from "react";
import type { Task } from "@/lib/types";
import type { SharedListData } from "@/lib/storage";
import {
  DAILY_CAP_CHANGE_EVENT,
  readSavedDailyCap,
} from "@/lib/smartReschedule";

interface UseAppShellLifecycleArgs {
  currentView: string;
  currentSharedListId: string | undefined;
  selectedTaskId: string | null;
  tasks: Task[];
  sharedLists: Record<string, SharedListData>;
  quickAddRef: RefObject<HTMLInputElement | null>;
  setSmartDailyCap: (cap: number) => void;
  setIsInboxPickerOpen: (open: boolean) => void;
  setQuickAddHint: (hint: boolean) => void;
  onSelectTask: (taskId: string) => void;
}

/**
 * useAppShellLifecycle — 集中管理 AppShell 的全域事件監聽與生命週期同步
 *
 * 1. 每日上限設定同步（DAILY_CAP_CHANGE_EVENT）
 * 2. 離開收集箱或切換至共用清單時收起智慧排程面板
 * 3. Cmd/Ctrl+K 快速新增快捷鍵
 * 4. 選取任務被刪除時自動清除選取狀態
 */
export function useAppShellLifecycle({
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
}: UseAppShellLifecycleArgs) {
  useEffect(() => {
    setSmartDailyCap(readSavedDailyCap());
    const syncCap = () => setSmartDailyCap(readSavedDailyCap());
    window.addEventListener(DAILY_CAP_CHANGE_EVENT, syncCap);
    return () => window.removeEventListener(DAILY_CAP_CHANGE_EVENT, syncCap);
  }, [setSmartDailyCap]);

  useEffect(() => {
    if (currentView !== "inbox" || currentSharedListId) {
      setIsInboxPickerOpen(false);
    }
  }, [currentView, currentSharedListId, setIsInboxPickerOpen]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        quickAddRef.current?.focus();
        setQuickAddHint(true);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [quickAddRef, setQuickAddHint]);

  useEffect(() => {
    if (selectedTaskId && tasks.length > 0) {
      const isPersonalTask = tasks.some((t) => t.id === selectedTaskId);
      const isSharedTask = Object.values(sharedLists)
        .flatMap((list) => list.tasks)
        .some((t) => t.id === selectedTaskId);
      if (!isPersonalTask && !isSharedTask) {
        onSelectTask(selectedTaskId);
      }
    }
  }, [tasks, sharedLists, selectedTaskId, onSelectTask]);
}

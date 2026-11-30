"use client";

import { useCallback, useRef, useState } from "react";
import type { Task } from "@/lib/types";

/** TaskForm 的提交資料型別 */
export type TaskFormData = Partial<Task> & { title: string };

export interface UseAppShellQuickAddArgs {
  quickAdd: (
    text: string,
    opts: {
      listId?: string;
      defaultDueDate?: string;
      currentView?: string;
    },
  ) => void;
  quickAddToShared: (sharedListId: string, text: string) => void;
  currentListId: string | undefined;
  currentView: string;
  currentSharedListId: string | undefined;
}

/**
 * useAppShellQuickAdd — 快速新增輸入（個人 / 共用）的狀態與提交邏輯
 */
export function useAppShellQuickAdd({
  quickAdd,
  quickAddToShared,
  currentListId,
  currentView,
  currentSharedListId,
}: UseAppShellQuickAddArgs) {
  const [quickAddInput, setQuickAddInput] = useState("");
  const [quickAddHint, setQuickAddHint] = useState(false);
  const [sharedQuickAddInput, setSharedQuickAddInput] = useState("");
  const sharedQuickAddRef = useRef<HTMLInputElement>(null);
  const quickAddRef = useRef<HTMLInputElement>(null);
  const brainDumpRef = useRef<HTMLTextAreaElement>(null);

  const handleQuickAdd = useCallback(() => {
    if (!quickAddInput.trim()) return;
    // §FIX: 帶 listId 進 addTask,確保在「修繕清單」等自建清單頁面使用 Quick Add
    // 時,任務會落到當前清單,而不是回到收集箱。currentListId 從 useApp() 取最新值。
    // currentView === "today" 時,把今天日期作為預設 dueDate(NLP 沒解析到日期才套)。
    const todayISO = new Date().toISOString().split("T")[0];
    quickAdd(quickAddInput, {
      listId: currentListId,
      defaultDueDate: currentView === "today" ? todayISO : undefined,
      currentView,
    });
    setQuickAddInput("");
    // L3.5「無摩擦連擊輸入」：Enter 建立任務後，游標留在輸入框，可盲打連續新增
    // 收集箱空狀態時 focus textarea，其他狀態 focus input
    if (currentView === "inbox" && brainDumpRef.current) {
      brainDumpRef.current.focus();
      brainDumpRef.current.style.height = "auto";
    } else {
      quickAddRef.current?.focus();
    }
  }, [quickAdd, quickAddInput, currentView, currentListId]);

  const handleSharedQuickAdd = useCallback(() => {
    if (!sharedQuickAddInput.trim() || !currentSharedListId) return;
    quickAddToShared(currentSharedListId, sharedQuickAddInput);
    setSharedQuickAddInput("");
    sharedQuickAddRef.current?.blur();
  }, [quickAddToShared, sharedQuickAddInput, currentSharedListId]);

  return {
    quickAddInput,
    setQuickAddInput,
    quickAddHint,
    setQuickAddHint,
    sharedQuickAddInput,
    setSharedQuickAddInput,
    sharedQuickAddRef,
    quickAddRef,
    brainDumpRef,
    handleQuickAdd,
    handleSharedQuickAdd,
  };
}

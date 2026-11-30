"use client";

import { useMemo } from "react";
import type { AppView, Task } from "@/lib/types";
import type { SharedListData } from "@/lib/storage";
import { getLocalToday } from "@/lib/dateUtils";
import { partitionInboxActiveTasks } from "@/lib/smartReschedule";

export interface UseTaskGroupingArgs {
  currentView: AppView;
  currentSharedListId: string | undefined;
  activeFilter: { status?: Task["status"] };
  searchQuery: string;
  filteredTasks: Task[];
  sharedLists: Record<string, SharedListData>;
  tasks: Task[];
}

export interface TaskGrouping {
  sharedListTasks: Task[];
  sharedFilteredTasks: Task[];
  explicitlyShowingDone: boolean;
  displayTasks: Task[];
  activeTasks: Task[];
  completedTasks: Task[];
  overdueTasks: Task[];
  todayActiveTasks: Task[];
  isPersonalInbox: boolean;
  inboxTodayStr: string;
  inboxUnscheduledTasks: Task[];
  inboxScheduledTasks: Task[];
}

/**
 * useTaskGrouping — 任務分流（個人／共用、已完成／進行中、今日／逾期、收集箱雙區）
 */
export function useTaskGrouping({
  currentView,
  currentSharedListId,
  activeFilter,
  searchQuery,
  filteredTasks,
  sharedLists,
}: UseTaskGroupingArgs): TaskGrouping {
  const sharedListTasks: Task[] = currentSharedListId
    ? sharedLists[currentSharedListId]?.tasks ?? []
    : [];

  const sharedFilteredTasks = useMemo(() => {
    let result = sharedListTasks;
    if (activeFilter.status) {
      result = result.filter((task) => task.status === activeFilter.status);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.description?.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q)) ||
          t.subTasks?.some((s) => s.title.toLowerCase().includes(q)),
      );
    }
    return result;
  }, [sharedListTasks, activeFilter.status, searchQuery]);

  // 用戶主動點了「已完成」狀態標籤時,只顯示已完成
  const explicitlyShowingDone = activeFilter.status === "done";
  // L6.5:已完成任務一律顯示在底部折疊區,所以 displayTasks 永遠包含全部
  // 例外:用戶主動點「已完成」chip 時,只渲染 done — 此時 activeTasks 借用整個 displayTasks
  // 避免 activeTasks = 0 + completedTasks 被 L6.5 折疊區跳過(!explicitlyShowingDone 條件)而空白
  const displayTasks = explicitlyShowingDone
    ? filteredTasks.filter((t) => t.status === "done")
    : filteredTasks;
  const activeTasks = explicitlyShowingDone
    ? displayTasks
    : displayTasks.filter((t) => t.status !== "done");

  // ── 收集箱未排期任務（Pull-based 撈取排程的資料來源）────────────
  // 視圖邊界：僅限個人收集箱（排除共用清單與「已完成」篩選）
  const isPersonalInbox =
    currentView === "inbox" && !currentSharedListId && !explicitlyShowingDone;

  const inboxTodayStr = getLocalToday();

  const completedTasks = explicitlyShowingDone
    ? []
    : displayTasks.filter((t) => t.status === "done");
  // T2「過期」分流：只對 today 視圖有意義（其他 view 的 overdue 已在 getFilteredTasks 規則裡處理）
  // - today 視圖：dueDate < today & 未完成 → 走 overdue 區
  // - 其他視圖：退化成 0，避免把 next7days 內的昨日任務誤塞到「已過期」
  const overdueTasks =
    currentView === "today" && !explicitlyShowingDone
      ? activeTasks.filter((t) => {
          if (!t.dueDate) return false;
          return t.dueDate < getLocalToday();
        })
      : [];
  // T2 today 主區僅顯示「今日 + 未過期」的任務
  const todayActiveTasks =
    currentView === "today" && !explicitlyShowingDone
      ? activeTasks.filter((t) => {
          if (!t.dueDate) return true; // 沒設 dueDate 的任務也照常顯示
          return t.dueDate >= getLocalToday();
        })
      : activeTasks;

  // ── 個人收集箱雙區分組：尚未排期 / 已排好日期 ────────────────
  // 守恆性：兩段長度總和 === todayActiveTasks.length（零遺漏、零重複）
  const { unscheduled: inboxUnscheduledTasks, scheduled: inboxScheduledTasks } = useMemo(
    () =>
      isPersonalInbox
        ? partitionInboxActiveTasks(todayActiveTasks)
        : { unscheduled: [] as Task[], scheduled: [] as Task[] },
    [isPersonalInbox, todayActiveTasks],
  );

  return {
    sharedListTasks,
    sharedFilteredTasks,
    explicitlyShowingDone,
    displayTasks,
    activeTasks,
    completedTasks,
    overdueTasks,
    todayActiveTasks,
    isPersonalInbox,
    inboxTodayStr,
    inboxUnscheduledTasks,
    inboxScheduledTasks,
  };
}

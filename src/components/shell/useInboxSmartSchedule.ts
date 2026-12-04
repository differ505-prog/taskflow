"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Task } from "@/lib/types";
import { haptic } from "@/lib/haptics";
import { toast } from "sonner";
import {
  suggestBestDateForTask,
  computeUnifiedSmartSchedulePlan,
  formatShortDateLabel,
  type SmartRescheduleAssignment,
} from "@/lib/smartReschedule";

export interface UseInboxSmartScheduleArgs {
  tasks: Task[];
  todayStr: string;
  dailyCap: number;
  unscheduledTasks: Task[];
  isPersonalInbox: boolean;
  isSmartMode: boolean;
  updateTask: (taskId: string, updates: Partial<Task>) => void;
  onBatchScheduled?: () => void;
}

/**
 * useInboxSmartSchedule — 收集箱統一智慧排程（失物招領 ＋ 尚未排期共享排程池）
 *
 * 紅線：不呼叫 router.push / setCurrentView / order = -1 / Modal
 * 復原安全：快照每位任務原本的 dueDate 與 startDate
 */
export function useInboxSmartSchedule({
  tasks,
  todayStr,
  dailyCap,
  unscheduledTasks,
  isPersonalInbox,
  isSmartMode,
  updateTask,
  onBatchScheduled,
}: UseInboxSmartScheduleArgs) {
  const [smartPickedIds, setSmartPickedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!isSmartMode) {
      setSmartPickedIds([]);
    }
  }, [isSmartMode]);

  /** 失物招領任務（個人收集箱且 dueDate < todayStr） */
  const lostTasks = useMemo(() => {
    if (!isPersonalInbox) return [];
    return tasks.filter(
      (t) =>
        !t.isArchived &&
        t.status !== "done" &&
        !t.parentId &&
        t.dueDate !== undefined &&
        t.dueDate < todayStr,
    );
  }, [isPersonalInbox, tasks, todayStr]);

  /** 跨區合併候選池（失物招領 + 尚未排期） */
  const unifiedCandidates = useMemo(
    () => [...lostTasks, ...unscheduledTasks],
    [lostTasks, unscheduledTasks],
  );

  /** 過濾掉已被完成／封存／排走的有效 ID */
  const activeSmartPickedIds = useMemo(() => {
    const validIds = new Set(unifiedCandidates.map((t) => t.id));
    return smartPickedIds.filter((id) => validIds.has(id));
  }, [smartPickedIds, unifiedCandidates]);

  /** 單一共享排程計畫（跨區共算剩餘配額，絕不撞車） */
  const unifiedSmartPlan = useMemo(
    () =>
      computeUnifiedSmartSchedulePlan(
        activeSmartPickedIds,
        unifiedCandidates,
        tasks,
        todayStr,
        { dailyCap },
      ),
    [activeSmartPickedIds, unifiedCandidates, tasks, todayStr, dailyCap],
  );

  const unifiedAssignmentById = useMemo(
    () => new Map(unifiedSmartPlan.map((item) => [item.task.id, item])),
    [unifiedSmartPlan],
  );

  const unpickedLostCount = useMemo(() => {
    const pickedSet = new Set(activeSmartPickedIds);
    return lostTasks.filter((t) => !pickedSet.has(t.id)).length;
  }, [lostTasks, activeSmartPickedIds]);

  const toggleSmartPick = useCallback((taskId: string) => {
    setSmartPickedIds((prev) =>
      prev.includes(taskId)
        ? prev.filter((id) => id !== taskId)
        : [...prev, taskId],
    );
    haptic("selection");
  }, []);

  const ensureSmartPick = useCallback((taskId: string) => {
    setSmartPickedIds((prev) => (prev.includes(taskId) ? prev : [...prev, taskId]));
    haptic("selection");
  }, []);

  const selectAllLost = useCallback(() => {
    setSmartPickedIds((prev) => {
      const existing = new Set(prev);
      const additions = lostTasks
        .map((t) => t.id)
        .filter((id) => !existing.has(id));
      return additions.length > 0 ? [...prev, ...additions] : prev;
    });
    haptic("selection");
  }, [lostTasks]);

  const resetSmartPicks = useCallback(() => {
    setSmartPickedIds([]);
    haptic("selection");
  }, []);
  // O(1) 共用計算：收集箱單筆無日期任務（非重複）的下一個最佳空檔落點
  const nextInboxOpenSlot = useMemo(() => {
    if (!isPersonalInbox || unscheduledTasks.length === 0) return null;
    return suggestBestDateForTask(unscheduledTasks[0], tasks, todayStr, {
      dailyCap,
    });
  }, [isPersonalInbox, unscheduledTasks, tasks, todayStr, dailyCap]);

  const smartLabel = nextInboxOpenSlot
    ? `排 ${formatShortDateLabel(nextInboxOpenSlot.targetDate, todayStr)}`
    : undefined;
  const smartTitle = nextInboxOpenSlot
    ? `智慧排入 ${formatShortDateLabel(nextInboxOpenSlot.targetDate, todayStr)}（原 ${nextInboxOpenSlot.existingLoadBefore} 件硬排程）`
    : undefined;

  /** 單筆智慧排入：排到下一個最佳空檔日，附 5 秒復原 */
  const handleSmartScheduleOne = useCallback(
    (taskId: string) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;
      if (task.dueDate || task.startDate) return;

      const assignment = suggestBestDateForTask(task, tasks, todayStr, {
        dailyCap,
      });
      if (!assignment) return;

      updateTask(task.id, { dueDate: assignment.targetDate });
      haptic("selection");

      const label = formatShortDateLabel(assignment.targetDate, todayStr);
      toast.success(`已排入 ${label}（原 ${assignment.existingLoadBefore} 件硬排程）`, {
        duration: 5000,
        action: {
          label: "復原",
          onClick: () => {
            updateTask(task.id, { dueDate: undefined });
          },
        },
      });
    },
    [tasks, todayStr, dailyCap, updateTask],
  );

  /** 批次智慧排入：同時支援失物招領與尚未排期，附 5 秒完整復原 */
  const handleSmartScheduleBatch = useCallback(
    (assignments: SmartRescheduleAssignment[]) => {
      if (assignments.length === 0) return;

      const snapshots = assignments.map((item) => ({
        id: item.task.id,
        prevDueDate: item.task.dueDate,
        prevStartDate: item.task.startDate,
      }));

      for (const item of assignments) {
        const updates: Partial<Task> = { dueDate: item.targetDate };
        if (item.newStartDate !== undefined) {
          updates.startDate = item.newStartDate;
        }
        updateTask(item.task.id, updates);
      }
      setSmartPickedIds([]);
      onBatchScheduled?.();
      haptic("success");

      toast.success(`已將 ${assignments.length} 項任務依序排入未來空檔`, {
        duration: 5000,
        action: {
          label: "復原",
          onClick: () => {
            for (const snap of snapshots) {
              updateTask(snap.id, {
                dueDate: snap.prevDueDate,
                ...(snap.prevStartDate !== undefined ? { startDate: snap.prevStartDate } : {}),
              });
            }
          },
        },
      });
    },
    [updateTask, onBatchScheduled],
  );

  /** 無罪赦免：移到封存（非責備語氣包裝） */
  const handleArchiveUnscheduledTask = useCallback(
    (task: Task) => {
      updateTask(task.id, { isArchived: true });
      haptic("selection");

      toast.success(`已放進封存：「${task.title}」`, {
        duration: 5000,
        action: {
          label: "復原",
          onClick: () => {
            updateTask(task.id, { isArchived: false });
          },
        },
      });
    },
    [updateTask],
  );

  return {
    lostTasks,
    activeSmartPickedIds,
    unifiedSmartPlan,
    unifiedAssignmentById,
    unpickedLostCount,
    toggleSmartPick,
    ensureSmartPick,
    selectAllLost,
    resetSmartPicks,
    nextInboxOpenSlot,
    smartLabel,
    smartTitle,
    handleSmartScheduleOne,
    handleSmartScheduleBatch,
    handleArchiveUnscheduledTask,
  };
}

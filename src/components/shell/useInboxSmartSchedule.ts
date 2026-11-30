"use client";

import { useCallback, useMemo } from "react";
import type { Task } from "@/lib/types";
import { haptic } from "@/lib/haptics";
import { toast } from "sonner";
import {
  suggestBestDateForTask,
  formatShortDateLabel,
  type SmartRescheduleAssignment,
} from "@/lib/smartReschedule";

export interface UseInboxSmartScheduleArgs {
  tasks: Task[];
  todayStr: string;
  dailyCap: number;
  unscheduledTasks: Task[];
  isPersonalInbox: boolean;
  updateTask: (taskId: string, updates: Partial<Task>) => void;
  onBatchScheduled?: () => void;
}

/**
 * useInboxSmartSchedule — 收集箱的「智慧排程」動作（單筆 + 批次 + 無罪赦免）
 *
 * 紅線：不呼叫 router.push / setCurrentView / order = -1 / Modal
 * 復原安全：直接呼叫 updateTask(taskId, { dueDate: undefined })
 */
export function useInboxSmartSchedule({
  tasks,
  todayStr,
  dailyCap,
  unscheduledTasks,
  isPersonalInbox,
  updateTask,
  onBatchScheduled,
}: UseInboxSmartScheduleArgs) {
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

  /** 批次智慧排入：只排使用者親手點選的任務，附 5 秒復原 */
  const handleSmartScheduleBatch = useCallback(
    (assignments: SmartRescheduleAssignment[]) => {
      if (assignments.length === 0) return;

      for (const item of assignments) {
        updateTask(item.task.id, { dueDate: item.targetDate });
      }
      onBatchScheduled?.();
      haptic("success");

      toast.success(`已將 ${assignments.length} 項任務排入未來空檔`, {
        duration: 5000,
        action: {
          label: "復原",
          onClick: () => {
            for (const item of assignments) {
              updateTask(item.task.id, { dueDate: undefined });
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
    nextInboxOpenSlot,
    smartLabel,
    smartTitle,
    handleSmartScheduleOne,
    handleSmartScheduleBatch,
    handleArchiveUnscheduledTask,
  };
}

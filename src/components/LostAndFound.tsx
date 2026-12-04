"use client";
import { getLocalToday } from "@/lib/dateUtils";

import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Leaf, ArchiveRestore, Circle } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/AppContext";
import type { Task } from "@/lib/types";
import {
  DEFAULT_DAILY_HARD_CAP,
  formatShortDateLabel,
  computeSmartReschedulePlan,
  type SmartRescheduleAssignment,
} from "@/lib/smartReschedule";
import { haptic } from "@/lib/haptics";
import { fireTaskDoneConfetti, playTaskDoneSound } from "@/lib/confetti";

export interface LostAndFoundProps {
  /** 是否正處於全頁統一「智能排程模式」 */
  isSmartMode?: boolean;
  /** 進入統一智能排程模式（可選擇預先勾選指定任務） */
  onEnterSmartMode?: (initialTaskId?: string) => void;
  /** 與尚未排期區共享的優先序 ID 清單 */
  selectedIds?: string[];
  /** 與尚未排期區共享的即時排程落點對照表 */
  assignmentById?: Map<string, SmartRescheduleAssignment>;
  /** 切換統一排程池內的選取狀態 */
  onTogglePick?: (taskId: string) => void;
  /** 全站同步的每日硬排程上限 */
  dailyCap?: number;
}

/**
 * LostAndFound — 失物招領
 *
 * 品牌承諾:真實與脆弱（Authenticity & Vulnerability）
 * - 不稱「過期」、「未完成」、「昨天沒做」等責備語氣
 * - 標題用「失物招領」:把任務視為「被遺忘的念頭」,而非「債務」
 * - 不抖動、不警示色、不催促
 *
 * 統一排程互動（與尚未排期區完全一致）:
 * - 最左圓圈：真實完成檢核框（支援循環任務與 5 秒復原）
 * - 一般模式：單筆「✨ 排 M/d」與「🍃 無罪赦免」＋ 右上角「✨ 智能排程」入口
 * - 智能排程模式：與尚未排期共享頂部唯一控制條與 1→2→3 配額計算，絕不撞車
 *
 * Anti-pattern 防護（破壞產品核心=死罪）:
 * - 零紅色警告:絕對禁止 bg-red-* / text-red-* / border-red-* 等任何 red 色系 className
 * - 零自動刪除:禁止任何 Cron / setInterval / useEffect 自動刪除或標記
 * - 零焦慮視覺:禁止驚嘆號、抖動動畫等製造恐慌的設計
 * - 零責備語氣:標題與按鈕都正念
 */

export default function LostAndFound({
  isSmartMode = false,
  onEnterSmartMode,
  selectedIds = [],
  assignmentById,
  onTogglePick,
  dailyCap = DEFAULT_DAILY_HARD_CAP,
}: LostAndFoundProps) {
  const { tasks, updateTask, completeTask } = useApp();

  const today = getLocalToday(); // YYYY-MM-DD（本地時區）

  /**
   * 篩選條件:
   * - dueDate < today (有截止日且已過)
   * - status !== "done" (還沒完成)
   * - !isArchived (沒被封存)
   * - !parentId (不是子任務)
   */
  const lostTasks = useMemo(() => {
    return tasks.filter(
      (t) =>
        !t.isArchived &&
        t.status !== "done" &&
        !t.parentId &&
        t.dueDate !== undefined &&
        t.dueDate < today,
    );
  }, [tasks, today]);

  /** 一般模式下的單筆建議落點 */
  const normalSmartPlan = useMemo(
    () =>
      computeSmartReschedulePlan(lostTasks, tasks, today, {
        dailyCap,
      }),
    [lostTasks, tasks, today, dailyCap],
  );

  /** 智能排程模式下：已挑選的項目依點選順序浮在上方，其餘接在後面 */
  const smartOrderedItems = useMemo(() => {
    if (!isSmartMode) return normalSmartPlan;
    const pickedRank = new Map(selectedIds.map((id, idx) => [id, idx]));
    return [...normalSmartPlan].sort((a, b) => {
      const ra = pickedRank.get(a.task.id);
      const rb = pickedRank.get(b.task.id);
      if (ra !== undefined && rb !== undefined) return ra - rb;
      if (ra !== undefined) return -1;
      if (rb !== undefined) return 1;
      return 0;
    });
  }, [isSmartMode, normalSmartPlan, selectedIds]);

  // 篩選為空 → 不渲染任何東西(零視覺噪音)
  if (lostTasks.length === 0) return null;

  /**
   * 單筆智慧排入：排到該列顯示的目標空檔日，附 5 秒 Undo
   */
  const handleSmartResurrectOne = (assignment: SmartRescheduleAssignment) => {
    const { task, targetDate, newStartDate, existingLoadBefore } = assignment;
    const prevDueDate = task.dueDate;
    const prevStartDate = task.startDate;

    const updates: Partial<Task> = { dueDate: targetDate };
    if (newStartDate !== undefined) {
      updates.startDate = newStartDate;
    }

    updateTask(task.id, updates);
    haptic("selection");

    const label = formatShortDateLabel(targetDate, today);
    toast.success(`已排入 ${label}（原 ${existingLoadBefore} 件硬排程）`, {
      duration: 5000,
      action: {
        label: "復原",
        onClick: () => {
          updateTask(task.id, {
            dueDate: prevDueDate,
            ...(prevStartDate !== undefined ? { startDate: prevStartDate } : {}),
          });
        },
      },
    });
  };

  /**
   * 無罪赦免:isArchived = true(移到封存頁)
   */
  const handleDismiss = (task: Task) => {
    updateTask(task.id, { isArchived: true });
  };

  /**
   * 標記完成：左圓圈還原為真實完成檢核框，支援循環任務與 5 秒復原
   */
  const handleCompleteOne = (task: Task, e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const prevStatus = task.status;
    const prevCompletedAt = task.completedAt;
    const prevDueDate = task.dueDate;
    const prevStartDate = task.startDate;
    const prevRecurrence = task.recurrence;

    completeTask(task.id);
    fireTaskDoneConfetti(e.currentTarget);
    playTaskDoneSound();
    haptic("success");

    const message = prevRecurrence
      ? `已完成本次「${task.title}」，已推進至下次循環`
      : `已完成「${task.title}」`;

    toast.success(message, {
      duration: 5000,
      action: {
        label: "復原",
        onClick: () => {
          updateTask(task.id, {
            status: prevStatus,
            completedAt: prevCompletedAt,
            ...(prevRecurrence
              ? {
                  dueDate: prevDueDate,
                  ...(prevStartDate !== undefined ? { startDate: prevStartDate } : {}),
                  recurrence: prevRecurrence,
                }
              : {}),
          });
        },
      },
    });
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="mb-4 overflow-hidden rounded-2xl border"
      style={{ background: "var(--surface-muted)", borderColor: "var(--border)" }}
      aria-labelledby="lost-and-found-title"
    >
      {/* 標題列 — 統一入口，無重複的每日上限控制條 */}
      <header className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3.5 pb-2">
        <div className="flex items-center gap-2 min-w-0">
          <ArchiveRestore
            className="h-4 w-4 flex-shrink-0"
            style={{ color: "var(--text-tertiary)" }}
            aria-hidden
          />
          <h2
            id="lost-and-found-title"
            className="text-sm font-medium flex-shrink-0"
            style={{ color: "var(--text-secondary)" }}
          >
            失物招領
          </h2>
          <span
            className="text-[11px] px-1.5 py-0.5 rounded-full tabular-nums flex-shrink-0"
            style={{
              background: "var(--surface)",
              color: "var(--text-tertiary)",
            }}
          >
            {lostTasks.length}
          </span>
          <span
            className="text-xs truncate"
            style={{ color: "var(--text-tertiary)" }}
            aria-live="polite"
          >
            {isSmartMode
              ? "· 點圓圈完成 · 點標題加入上方排程"
              : "· 點圓圈完成"}
          </span>
        </div>

        {!isSmartMode && onEnterSmartMode && (
          <button
            type="button"
            onClick={() => {
              haptic("selection");
              onEnterSmartMode();
            }}
            className="flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium transition-all duration-150 hover:scale-[1.02] active:scale-[0.98] min-h-[36px] sm:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
            style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
            title="進入統一智能排程模式，與未排期任務一起配額"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>智能排程</span>
          </button>
        )}
      </header>

      {/* 清單：最左真實完成圓圈，中間標題（一般模式點進排程／排程模式切換序號），右側動作 */}
      <ul className="px-2 pb-2">
        <AnimatePresence initial={false}>
          {smartOrderedItems.map((item) => {
            const { task, targetDate, existingLoadBefore } = item;
            const rankIndex = selectedIds.indexOf(task.id);
            const isPicked = isSmartMode && rankIndex !== -1;
            const sharedAssignment = isSmartMode ? assignmentById?.get(task.id) : undefined;
            const previewDate = sharedAssignment?.targetDate ?? targetDate;
            const previewLabel = formatShortDateLabel(previewDate, today);

            return (
              <motion.li
                key={task.id}
                layout
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="flex items-center justify-between gap-1.5 px-2 py-2 border-t first:border-t-0"
                style={{ borderColor: "var(--border)" }}
              >
                {/* 最左側：真實完成圓圈（不觸發排序） */}
                <button
                  type="button"
                  onClick={(e) => handleCompleteOne(task, e)}
                  aria-label={`完成「${task.title}」`}
                  title="標記完成"
                  className="touch-target -ml-2 flex-shrink-0 rounded-full transition-transform hover:scale-110 active:scale-95 text-[var(--text-tertiary)] hover:text-[var(--status-success)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
                >
                  <Circle className="w-[18px] h-[18px]" aria-hidden />
                </button>

                {/* 中間：一般模式點標題進入智能排程；排程模式點標題切換 1→2→3 */}
                <button
                  type="button"
                  onClick={() => {
                    if (isSmartMode) {
                      onTogglePick?.(task.id);
                    } else {
                      onEnterSmartMode?.(task.id);
                    }
                  }}
                  aria-pressed={isSmartMode ? isPicked : undefined}
                  className="flex items-center gap-2 min-w-0 flex-1 text-left rounded-lg py-1 transition-opacity hover:opacity-90 active:scale-[0.99] min-h-[44px] sm:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
                  title={
                    isSmartMode
                      ? isPicked
                        ? `目前第 ${rankIndex + 1} 優先，點擊取消編號`
                        : "點擊標記為優先排程"
                      : "點擊進入智能排程並標記此任務"
                  }
                >
                  {isPicked && (
                    <span
                      className="w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-semibold flex-shrink-0 transition-colors tabular-nums"
                      style={{
                        background: "var(--brand)",
                        color: "var(--brand-foreground)",
                      }}
                    >
                      {rankIndex + 1}
                    </span>
                  )}
                  <span
                    className={
                      isPicked
                        ? "line-clamp-2 break-words text-sm font-medium"
                        : "line-clamp-2 break-words text-sm"
                    }
                    style={{ color: isPicked ? "var(--text-primary)" : "var(--text-secondary)" }}
                  >
                    {task.title}
                  </span>
                </button>

                {/* 右側：智能排程模式顯示即時共算落點預覽或無罪赦免；一般模式顯示單筆排程或無罪赦免 */}
                <div className="flex flex-shrink-0 items-center gap-1">
                  {isSmartMode ? (
                    sharedAssignment ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs shadow-sm"
                        style={{
                          background: "var(--surface)",
                          color: "var(--brand)",
                          borderColor: "var(--border)",
                        }}
                        title={`該日原 ${sharedAssignment.existingLoadBefore} 件硬排程`}
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden />
                        <span>排 {previewLabel}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDismiss(task)}
                        aria-label={`無罪赦免「${task.title}」,徹底釋放`}
                        title="無罪赦免 — 徹底放下"
                        className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] min-h-[36px] sm:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
                        style={{
                          background: "var(--surface)",
                          color: "var(--text-secondary)",
                          borderColor: "var(--border)",
                        }}
                      >
                        <Leaf className="h-3.5 w-3.5" aria-hidden />
                        無罪赦免
                      </button>
                    )
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleSmartResurrectOne(item)}
                        aria-label={`復活「${task.title}」，排入 ${previewLabel}`}
                        title={`排入 ${previewLabel}（該日原 ${existingLoadBefore} 件硬排程）`}
                        className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] min-h-[36px] sm:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
                        style={{
                          background: "var(--surface)",
                          color: "var(--text-secondary)",
                          borderColor: "var(--border)",
                        }}
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden />
                        <span>排 {previewLabel}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDismiss(task)}
                        aria-label={`無罪赦免「${task.title}」,徹底釋放`}
                        title="無罪赦免 — 徹底放下"
                        className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] min-h-[36px] sm:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
                        style={{
                          background: "var(--surface)",
                          color: "var(--text-secondary)",
                          borderColor: "var(--border)",
                        }}
                      >
                        <Leaf className="h-3.5 w-3.5" aria-hidden />
                        無罪赦免
                      </button>
                    </>
                  )}
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </motion.section>
  );
}

"use client";
import { getLocalToday } from "@/lib/dateUtils";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Leaf, ArchiveRestore, CalendarClock, RotateCcw, Circle } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/AppContext";
import type { Task } from "@/lib/types";
import {
  DEFAULT_DAILY_HARD_CAP,
  DAILY_CAP_OPTIONS,
  DAILY_CAP_CHANGE_EVENT,
  readSavedDailyCap,
  saveDailyCap,
  formatShortDateLabel,
  computeSmartReschedulePlan,
  type SmartRescheduleAssignment,
} from "@/lib/smartReschedule";
import { haptic } from "@/lib/haptics";
import { fireTaskDoneConfetti, playTaskDoneSound } from "@/lib/confetti";

/**
 * LostAndFound — 失物招領
 *
 * 品牌承諾:真實與脆弱（Authenticity & Vulnerability）
 * - 不稱「過期」、「未完成」、「昨天沒做」等責備語氣
 * - 標題用「失物招領」:把任務視為「被遺忘的念頭」,而非「債務」
 * - 不抖動、不警示色、不催促
 *
 * 溫柔的決策流（原地直接編輯，無重複子面板）:
 * - 左側真實完成圓圈：點選即可標記完成（支援循環任務推進與 5 秒復原）
 * - 原地 Tap-to-Rank：點任一列標題即依序標記 1→2→3，原地重排並即時重算每筆落點
 * - ✨ 全部智慧排入：依目前順序與未來 14 天每日硬排程負載（每日上限 3 件）一次攤平，附 5 秒復原
 * - ✨ 單筆「排 M/d」：只排入該筆至顯示的最空日，附 5 秒復原
 * - 🍃 無罪赦免：isArchived = true，移到封存頁。情緒包裝永遠與工程實作分離。
 *
 * Anti-pattern 防護（破壞產品核心=死罪）:
 * - 零紅色警告:絕對禁止 bg-red-* / text-red-* / border-red-* 等任何 red 色系 className
 * - 零自動刪除:禁止任何 Cron / setInterval / useEffect 自動刪除或標記
 * - 零焦慮視覺:禁止驚嘆號、抖動動畫等製造恐慌的設計
 * - 零責備語氣:標題與按鈕都正念
 */

export default function LostAndFound() {
  const { tasks, updateTask, completeTask } = useApp();
  const [rankedIds, setRankedIds] = useState<string[]>([]);
  const [dailyCap, setDailyCap] = useState<number>(DEFAULT_DAILY_HARD_CAP);

  useEffect(() => {
    setDailyCap(readSavedDailyCap());
    const syncCap = () => setDailyCap(readSavedDailyCap());
    window.addEventListener(DAILY_CAP_CHANGE_EVENT, syncCap);
    return () => window.removeEventListener(DAILY_CAP_CHANGE_EVENT, syncCap);
  }, []);

  const handleChangeDailyCap = (nextCap: number) => {
    setDailyCap(nextCap);
    saveDailyCap(nextCap);
    haptic("selection");
  };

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

  /** 過濾掉已被處理／封存的殘留 ID */
  const activeRankedIds = useMemo(() => {
    const validIds = new Set(lostTasks.map((t) => t.id));
    return rankedIds.filter((id) => validIds.has(id));
  }, [rankedIds, lostTasks]);

  const toggleRank = (taskId: string) => {
    setRankedIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
    haptic("selection");
  };

  /** 即時計算每筆的智慧落點（近端優先填滿 + 支援原地 Tap-to-Rank） */
  const smartPlan = useMemo(
    () =>
      computeSmartReschedulePlan(lostTasks, tasks, today, {
        dailyCap,
        customOrderIds: activeRankedIds,
      }),
    [lostTasks, tasks, today, dailyCap, activeRankedIds],
  );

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
    setRankedIds((prev) => prev.filter((id) => id !== task.id));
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
   * 一鍵全部智慧排入：依目前清單顯示的順序與日期落盤，附 5 秒全部 Undo
   */
  const handleConfirmBatchSmartSchedule = () => {
    if (smartPlan.length === 0) return;

    const snapshots = smartPlan.map((item) => ({
      id: item.task.id,
      prevDueDate: item.task.dueDate,
      prevStartDate: item.task.startDate,
    }));

    for (const item of smartPlan) {
      const updates: Partial<Task> = { dueDate: item.targetDate };
      if (item.newStartDate !== undefined) {
        updates.startDate = item.newStartDate;
      }
      updateTask(item.task.id, updates);
    }

    setRankedIds([]);
    haptic("success");

    toast.success(`已將 ${smartPlan.length} 項任務平均排入未來空檔`, {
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
  };

  /**
   * 無罪赦免:isArchived = true(移到封存頁)
   * 情緒包裝維持「原諒自己」的儀式感,底層才是工程上的封存操作。
   * §2 spec:不改名為「移至封存」— 前端情緒包裝與後端資料流永遠分離。
   * §3 anti-pattern:沒有自動刪除,Cron,或任何「用戶沒有按鈕就消失」的設計。
   */
  const handleDismiss = (task: Task) => {
    updateTask(task.id, { isArchived: true });
    setRankedIds((prev) => prev.filter((id) => id !== task.id));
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
    setRankedIds((prev) => prev.filter((id) => id !== task.id));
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
      {/* 標題列 — 柔和、不責備 + 原地重置與一鍵全部智慧排入 */}
      <header className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4 pb-2">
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
            className="text-xs truncate"
            style={{ color: "var(--text-tertiary)" }}
            aria-live="polite"
          >
            · {lostTasks.length} 個任務，點圓圈完成 · 點標題排優先序
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 flex-shrink-0">
          <div
            className="inline-flex items-center rounded-full border p-0.5 shadow-sm"
            style={{ background: "var(--surface)", borderColor: "var(--border)" }}
            role="group"
            aria-label="每日硬排程上限"
            title="調整每天最多填滿幾件硬排程，滿了自動往後溢流"
          >
            <span className="px-1.5 text-[11px]" style={{ color: "var(--text-tertiary)" }}>
              每日
            </span>
            {DAILY_CAP_OPTIONS.map((cap) => {
              const active = dailyCap === cap;
              return (
                <button
                  key={cap}
                  type="button"
                  onClick={() => handleChangeDailyCap(cap)}
                  aria-pressed={active}
                  className="min-w-[32px] h-[28px] sm:min-w-[24px] sm:h-[22px] rounded-full px-1.5 text-[11px] font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
                  style={
                    active
                      ? { background: "var(--brand)", color: "var(--brand-foreground)" }
                      : { color: "var(--text-secondary)" }
                  }
                >
                  {cap}
                </button>
              );
            })}
          </div>
          {activeRankedIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setRankedIds([]);
                haptic("selection");
              }}
              className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
              style={{
                background: "var(--surface)",
                color: "var(--text-secondary)",
                borderColor: "var(--border)",
              }}
              title="清除自訂編號，恢復預設排序"
            >
              <RotateCcw className="h-3 w-3" aria-hidden />
              重置
            </button>
          )}
          <button
            type="button"
            onClick={handleConfirmBatchSmartSchedule}
            className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium shadow-sm transition-all duration-200 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
            style={{ background: "var(--brand)", color: "var(--brand-foreground)" }}
            title={`從今天起依序填滿每日 ${dailyCap} 件硬排程，滿額自動順延`}
          >
            <CalendarClock className="h-3.5 w-3.5" aria-hidden />
            <span>全部智慧排入 ({smartPlan.length})</span>
          </button>
        </div>
      </header>

      {/* 單一清單：最左側真實完成圓圈，點擊標題標記優先序 1→2→3，右側單筆落點與無罪赦免 */}
      <ul className="px-2 pb-2">
        <AnimatePresence initial={false}>
          {smartPlan.map((item) => {
            const { task, targetDate, existingLoadBefore } = item;
            const rankIndex = activeRankedIds.indexOf(task.id);
            const isRanked = rankIndex !== -1;
            const targetLabel = formatShortDateLabel(targetDate, today);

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

                {/* 中間：點擊標題即可原地標記優先序 1→2→3 並即時重排 */}
                <button
                  type="button"
                  onClick={() => toggleRank(task.id)}
                  aria-pressed={isRanked}
                  className="group/rank flex items-center gap-2 min-w-0 flex-1 text-left rounded-lg py-1 transition-opacity hover:opacity-90 active:scale-[0.99] min-h-[44px] sm:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
                  title={
                    isRanked
                      ? `目前第 ${rankIndex + 1} 優先，點擊取消編號`
                      : "點擊標記為優先排程"
                  }
                >
                  {isRanked && (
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
                      isRanked
                        ? "line-clamp-2 break-words text-sm font-medium"
                        : "line-clamp-2 break-words text-sm"
                    }
                    style={{ color: isRanked ? "var(--text-primary)" : "var(--text-secondary)" }}
                  >
                    {task.title}
                  </span>
                </button>

                {/* 右側：兩個溫柔的按鈕 */}
                <div className="flex flex-shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleSmartResurrectOne(item)}
                    aria-label={`復活「${task.title}」，排入 ${targetLabel}`}
                    title={`排入 ${targetLabel}（該日原 ${existingLoadBefore} 件硬排程）`}
                    className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] min-h-[36px] sm:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
                    style={{
                      background: "var(--surface)",
                      color: "var(--text-secondary)",
                      borderColor: "var(--border)",
                    }}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden />
                    <span>排 {targetLabel}</span>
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
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </motion.section>
  );
}

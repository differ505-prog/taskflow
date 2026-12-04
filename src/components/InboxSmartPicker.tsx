"use client";

import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Leaf, Circle } from "lucide-react";
import { getLocalToday } from "@/lib/dateUtils";
import { haptic } from "@/lib/haptics";
import { fireTaskDoneConfetti, playTaskDoneSound } from "@/lib/confetti";
import type { Task } from "@/lib/types";
import {
  formatShortDateLabel,
  type SmartRescheduleAssignment,
} from "@/lib/smartReschedule";
import { UnifiedSmartScheduleBar } from "./UnifiedSmartScheduleBar";

/**
 * InboxSmartPicker — 收集箱「尚未排期」原地智能排程區
 *
 * 與 LostAndFound 共享同一份 selectedIds 與 assignmentById（單一排程池），
 * 無失物時內嵌唯一頂部控制條，有失物時則由頁頂 UnifiedSmartScheduleBar 統一控制。
 */

export interface InboxSmartPickerProps {
  unscheduledTasks: Task[];
  isOpen: boolean;
  selectedIds: string[];
  assignmentById: Map<string, SmartRescheduleAssignment>;
  onTogglePick: (taskId: string) => void;
  onArchiveTask: (task: Task) => void;
  onCompleteTask?: (taskId: string) => void;
  /** 當沒有失物招領任務時，在區塊頂部內嵌統一控制條 */
  showEmbeddedBar: boolean;
  dailyCap: number;
  onChangeDailyCap: (cap: number) => void;
  onReset: () => void;
  onConfirm: () => void;
  onClose: () => void;
}

export function InboxSmartPicker({
  unscheduledTasks,
  isOpen,
  selectedIds,
  assignmentById,
  onTogglePick,
  onArchiveTask,
  onCompleteTask,
  showEmbeddedBar,
  dailyCap,
  onChangeDailyCap,
  onReset,
  onConfirm,
  onClose,
}: InboxSmartPickerProps) {
  const today = getLocalToday();

  /** 已點選的依點選順序浮在最上方，未點選的維持原順序接在後面 */
  const orderedTasks = useMemo(() => {
    const pickedSet = new Set(selectedIds);
    const rankMap = new Map(selectedIds.map((id, idx) => [id, idx]));
    const selected = unscheduledTasks
      .filter((t) => pickedSet.has(t.id))
      .sort((a, b) => (rankMap.get(a.id) ?? 0) - (rankMap.get(b.id) ?? 0));
    const rest = unscheduledTasks.filter((t) => !pickedSet.has(t.id));
    return [...selected, ...rest];
  }, [selectedIds, unscheduledTasks]);

  if (!isOpen || unscheduledTasks.length === 0) return null;

  const handleCompleteClick = (
    task: Task,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    if (!onCompleteTask) return;
    onCompleteTask(task.id);
    fireTaskDoneConfetti(e.currentTarget);
    playTaskDoneSound();
    haptic("success");
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="mb-2 overflow-hidden rounded-2xl border"
      style={{ background: "var(--surface-muted)", borderColor: "var(--border)" }}
      aria-labelledby="inbox-smart-picker-title"
    >
      {showEmbeddedBar ? (
        <div className="border-b" style={{ borderColor: "var(--border)" }}>
          <UnifiedSmartScheduleBar
            embedded
            selectedCount={selectedIds.length}
            lostCount={0}
            unpickedLostCount={0}
            dailyCap={dailyCap}
            onChangeDailyCap={onChangeDailyCap}
            onSelectAllLost={() => {}}
            onReset={onReset}
            onConfirm={onConfirm}
            onClose={onClose}
          />
        </div>
      ) : null}

      <header className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3 pb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles
            className="h-3.5 w-3.5 flex-shrink-0"
            style={{ color: "var(--brand)" }}
            aria-hidden
          />
          <h2
            id="inbox-smart-picker-title"
            className="text-[12px] font-medium flex-shrink-0"
            style={{ color: "var(--text-secondary)" }}
          >
            尚未排期
          </h2>
          <span
            className="text-[11px] px-1.5 py-0.5 rounded-full tabular-nums flex-shrink-0"
            style={{
              background: "var(--surface)",
              color: "var(--text-tertiary)",
            }}
          >
            {unscheduledTasks.length}
          </span>
          <span
            className="text-xs truncate"
            style={{ color: "var(--text-tertiary)" }}
          >
            · 點圓圈完成 · 點標題加入上方排程
          </span>
        </div>
      </header>

      {/* 原地清單區：最左完成圓圈 + 中間點標題標記 1→2→3 + 右側落點預覽／放著 */}
      <ul className="px-2 pb-2">
        <AnimatePresence initial={false}>
          {orderedTasks.map((task) => {
            const rankIndex = selectedIds.indexOf(task.id);
            const isPicked = rankIndex !== -1;
            const assignment = assignmentById.get(task.id);

            return (
              <motion.li
                key={task.id}
                layout
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="border-t first:border-t-0"
                style={{ borderColor: "var(--border)" }}
              >
                <div className="flex items-center justify-between gap-1.5 px-2 py-2">
                  {/* 最左側：真實完成圓圈 */}
                  {onCompleteTask && (
                    <button
                      type="button"
                      onClick={(e) => handleCompleteClick(task, e)}
                      aria-label={`完成「${task.title}」`}
                      title="標記完成"
                      className="touch-target -ml-2 flex-shrink-0 rounded-full transition-transform hover:scale-110 active:scale-95 text-[var(--text-tertiary)] hover:text-[var(--status-success)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
                    >
                      <Circle className="w-[18px] h-[18px]" aria-hidden />
                    </button>
                  )}

                  {/* 中間：點擊標題即標記 1→2→3 */}
                  <button
                    type="button"
                    onClick={() => onTogglePick(task.id)}
                    aria-pressed={isPicked}
                    className="flex items-center gap-2 min-w-0 flex-1 text-left rounded-lg py-1 transition-opacity hover:opacity-90 active:scale-[0.99] min-h-[44px] sm:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
                    title={isPicked ? `目前第 ${rankIndex + 1} 優先，點擊取消編號` : "點擊標記為想排的任務"}
                  >
                    {isPicked && (
                      <span
                        className="w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-semibold flex-shrink-0 transition-colors tabular-nums"
                        style={{ background: "var(--brand)", color: "var(--brand-foreground)" }}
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

                  {/* 右側：共算落點預覽 或 溫柔放著 */}
                  <div className="flex flex-shrink-0 items-center gap-1">
                    {assignment ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs shadow-sm"
                        style={{
                          background: "var(--surface)",
                          color: "var(--brand)",
                          borderColor: "var(--border)",
                        }}
                        title={`該日原 ${assignment.existingLoadBefore} 件硬排程`}
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden />
                        <span>排 {formatShortDateLabel(assignment.targetDate, today)}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onArchiveTask(task)}
                        aria-label={`無罪赦免「${task.title}」`}
                        title="無罪赦免 — 移到封存"
                        className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] min-h-[36px] sm:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
                        style={{
                          background: "var(--surface)",
                          color: "var(--text-secondary)",
                          borderColor: "var(--border)",
                        }}
                      >
                        <Leaf className="h-3.5 w-3.5" aria-hidden />
                        放著
                      </button>
                    )}
                  </div>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </motion.section>
  );
}

export default InboxSmartPicker;

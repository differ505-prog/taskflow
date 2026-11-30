"use client";

import { LayoutGrid, List } from "lucide-react";
import type { Task, TaskStatus } from "@/lib/types";
import { StatusFilterChips } from "./StatusFilterChips";

export interface TaskListToolbarProps {
  tasks: Task[];
  activeStatus?: TaskStatus;
  onStatusChange: (status?: TaskStatus) => void;
  viewMode: "list" | "grid";
  onViewModeChange: (mode: "list" | "grid") => void;
  /** 「今天先這樣」按鈕（收集收尾） */
  showWrapUpButton: boolean;
  wrapUpDisabled: boolean;
  onWrapUp: () => void;
}

/**
 * TaskListToolbar — 任務列表工具列（永遠渲染，不隨內容切換）
 *
 * §Known Trap N：工具列必須永遠渲染。EmptyState 與 task list 是 toolbar 的 sibling，
 * 而非同一個 ternary 的對立分支 —— 否則「點了進行中 → 該清單沒進行中任務 → 整個區塊
 * 走向 EmptyState → chip 消失」的陷阱會再次發生。
 */
export function TaskListToolbar({
  tasks,
  activeStatus,
  onStatusChange,
  viewMode,
  onViewModeChange,
  showWrapUpButton,
  wrapUpDisabled,
  onWrapUp,
}: TaskListToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 mb-4 min-w-0">
      <StatusFilterChips
        tasks={tasks}
        activeStatus={activeStatus}
        onStatusChange={onStatusChange}
        className="flex-1"
      />
      <div className="flex items-center gap-2 flex-shrink-0">
        {showWrapUpButton && (
          <button
            onClick={onWrapUp}
            disabled={wrapUpDisabled}
            className="flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 rounded-full text-[12px] font-medium transition-all duration-150 hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            style={{
              background: "rgba(120,119,198,0.12)",
              color: "var(--text-secondary)",
            }}
            title="把未完成的任務收起來,給自己一個乾淨的開始"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path
                d="M1 6C1 3.24 3.24 1 6 1s5 2.24 5 5-2.24 5-5 5-5-2.24-5-5Z"
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <path
                d="M4 6l1.5 1.5L8 4.5"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            今天先這樣
          </button>
        )}
        <div
          className="flex items-center gap-0.5 p-1 rounded-xl"
          style={{ background: "neutral-100/80 dark:bg-neutral-800/80" }}
        >
          <button
            onClick={() => onViewModeChange("list")}
            className="p-1.5 rounded-lg transition-all duration-150"
            style={
              viewMode === "list"
                ? {
                    background: "white dark:bg-neutral-900",
                    border: "1px solid rgba(0,0,0,0.10)",
                    color: "var(--text-primary)",
                  }
                : { color: "var(--text-tertiary)" }
            }
            aria-label="列表檢視"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            onClick={() => onViewModeChange("grid")}
            className="p-1.5 rounded-lg transition-all duration-150"
            style={
              viewMode === "grid"
                ? {
                    background: "white dark:bg-neutral-900",
                    border: "1px solid rgba(0,0,0,0.10)",
                    color: "var(--text-primary)",
                  }
                : { color: "var(--text-tertiary)" }
            }
            aria-label="網格檢視"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

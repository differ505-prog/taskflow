"use client";

import { Trash2 } from "lucide-react";
import type { Task } from "@/lib/types";
import { haptic } from "@/lib/haptics";
import { SourcePlanBadge } from "@/components/SourcePlanBadge";

/** 取得優先級對應的顏色 */
export function getPriorityColor(priority: string): string {
  switch (priority) {
    case "do-now":
      return "#D70015";
    case "schedule":
      return "#F97316";
    case "delegate":
      return "#EAB308";
    default:
      return "#9CA3AF";
  }
}

export interface CalendarTaskItemProps {
  task: Task;
  isSelected: boolean;
  onClick: () => void;
  onToggleStatus: () => void;
  onDelete?: () => void;
}

/**
 * CalendarTaskItem — 日曆任務卡片（可點擊打開詳情）
 */
export function CalendarTaskItem({
  task,
  isSelected,
  onClick,
  onToggleStatus,
  onDelete,
}: CalendarTaskItemProps) {
  const isDone = task.status === "done";
  const priorityColor = getPriorityColor(task.priority);

  return (
    <div
      onClick={onClick}
      className={`
        group relative flex items-start gap-3 px-4 py-3 rounded-xl cursor-pointer
        transition-all duration-150 select-none
        ${isSelected ? "shadow-sm" : "hover:shadow-sm"}
      `}
      style={{
        background: isSelected ? "var(--brand-tint)" : "var(--surface-muted)",
      }}
    >
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleStatus();
        }}
        className="flex-shrink-0 mt-0.5 transition-transform duration-200 hover:scale-110 active:scale-90"
        aria-label={isDone ? "標記未完成" : "標記完成"}
      >
        {isDone ? (
          <div
            className="w-[18px] h-[18px] rounded-full"
            style={{ background: "var(--status-success)" }}
          />
        ) : (
          <div
            className="w-[18px] h-[18px] rounded-full border-2"
            style={{ borderColor: "var(--border-hover)" }}
          />
        )}
      </button>
      <div className="flex-1 min-w-0">
        <p
          className={`text-[14px] font-medium truncate ${isDone ? "line-through" : ""}`}
          style={isDone ? { color: "var(--text-tertiary)" } : { color: "var(--text-primary)" }}
        >
          {task.title}
        </p>
        <div className="flex flex-wrap items-center gap-3 mt-1.5">
          <div className="flex items-center gap-1">
            <div
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: priorityColor }}
            />
            <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
              {task.priority === "do-now"
                ? "速辦"
                : task.priority === "schedule"
                  ? "排程"
                  : task.priority === "delegate"
                    ? "轉交"
                    : "暫緩"}
            </span>
          </div>
          <SourcePlanBadge sourcePlan={task.sourcePlan} compact />
          {task.dueTime && (
            <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
              {task.dueTime}
            </span>
          )}
          {task.subTasks && task.subTasks.length > 0 && (
            <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
              {task.subTasks.filter((s) => s.status === "done").length}/{task.subTasks.length}
            </span>
          )}
        </div>
      </div>
      {/* 桌面 hover 刪除入口；mobile 仍走 swipe */}
      {onDelete && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            haptic("medium");
            onDelete();
          }}
          className="flex-shrink-0 -mr-2 p-1 rounded-lg opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[var(--hover-danger)] transition-all duration-150 active:scale-90"
          style={{ color: "var(--text-tertiary)" }}
          aria-label="刪除任務"
          title="刪除"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
      <div className="flex-shrink-0 mt-1" style={{ color: "var(--text-tertiary)" }}>
        <svg
          className="w-4 h-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5l7 7-7 7"
          />
        </svg>
      </div>
    </div>
  );
}

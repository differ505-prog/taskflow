"use client";

import type { Task, TaskStatus } from "@/lib/types";

const STATUS_FILTER_OPTIONS: ReadonlyArray<{ label: string; value?: TaskStatus }> = [
  { label: "全部" },
  { label: "進行中", value: "in-progress" },
  { label: "待辦中", value: "todo" },
  { label: "已完成", value: "done" },
];

export interface StatusFilterChipsProps {
  tasks: Task[];
  activeStatus?: TaskStatus;
  onStatusChange: (status?: TaskStatus) => void;
  className?: string;
}

/**
 * StatusFilterChips — 依任務狀態篩選的膠囊列
 */
export function StatusFilterChips({
  tasks,
  activeStatus,
  onStatusChange,
  className = "",
}: StatusFilterChipsProps) {
  return (
    <div
      className={`flex min-w-0 flex-wrap items-center gap-2 pb-1 touch-scroll ${className}`}
      role="group"
      aria-label="依任務狀態篩選"
    >
      {STATUS_FILTER_OPTIONS.map(({ label, value }) => {
        const isActive = activeStatus === value;
        const count = value
          ? tasks.filter((task) => task.status === value).length
          : tasks.length;

        return (
          <button
            key={value ?? "all"}
            type="button"
            onClick={() => onStatusChange(value)}
            aria-pressed={isActive}
            className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-all duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] sm:px-3.5"
            style={
              isActive
                ? {
                    background: "neutral-100 dark:bg-neutral-800",
                    color: "var(--text-primary)",
                    border: "1px solid rgba(0,0,0,0.10)",
                  }
                : { background: "transparent", color: "var(--text-secondary)" }
            }
          >
            <span>{label}</span>
            <span aria-label={`${count} 項`} style={{ opacity: 0.5 }}>
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

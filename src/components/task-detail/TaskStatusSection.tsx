"use client";

import type { TaskStatus } from "@/lib/types";

export interface TaskStatusSectionProps {
  status: TaskStatus;
  onChange: (status: TaskStatus) => void;
}

/**
 * TaskStatusSection — 任務狀態切換（待辦 / 進行中 / 已完成）
 */
export function TaskStatusSection({ status, onChange }: TaskStatusSectionProps) {
  return (
    <div>
      <label
        className="block mb-2 text-[13px] font-medium"
        style={{ color: "var(--text-secondary)" }}
      >
        狀態
      </label>
      <div className="flex gap-2">
        {(["todo", "in-progress", "done"] as TaskStatus[]).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onChange(s)}
            className="flex-1 py-2 px-3 rounded-xl text-[13px] font-medium transition-all duration-150 border"
            style={
              status === s
                ? {
                    background: "var(--text-primary)",
                    color: "var(--surface)",
                    borderColor: "var(--text-primary)",
                  }
                : {
                    background: "var(--surface-elevated)",
                    color: "var(--text-secondary)",
                    borderColor: "var(--border)",
                  }
            }
          >
            {s === "todo" ? "待辦" : s === "in-progress" ? "進行中" : "已完成"}
          </button>
        ))}
      </div>
    </div>
  );
}

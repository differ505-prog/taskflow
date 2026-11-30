"use client";

import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { isComposingKey } from "@/utils/imeGuard";

export interface TaskFormSubTasksProps {
  subTaskInputs: string[];
  setSubTaskInputs: (v: string[]) => void;
  subtaskInputRef: React.RefObject<HTMLInputElement | null>;
  subtaskInputValue: string;
  setSubtaskInputValue: (v: string) => void;
  addSubTask: () => void;
}

/**
 * TaskFormSubTasks — 子任務輸入與列表
 */
export function TaskFormSubTasks({
  subTaskInputs,
  setSubTaskInputs,
  subtaskInputRef,
  subtaskInputValue,
  setSubtaskInputValue,
  addSubTask,
}: TaskFormSubTasksProps) {
  return (
    <div>
      <label
        className="block mb-2 text-[13px] font-medium"
        style={{ color: "var(--text-secondary)" }}
      >
        子任務
      </label>
      {subTaskInputs.map((st, i) => (
        <div key={i} className="flex items-center gap-2 mb-2">
          <div
            className="w-4 h-4 rounded border-2 flex-shrink-0 flex items-center justify-center"
            style={{ borderColor: "var(--border-hover)" }}
          >
            <div className="w-2 h-2 rounded-sm" style={{ background: "var(--text-tertiary)" }} />
          </div>
          <span className="flex-1 text-[13px]" style={{ color: "var(--text-primary)" }}>
            {st}
          </span>
          <button
            type="button"
            onClick={() => setSubTaskInputs(subTaskInputs.filter((_, j) => j !== i))}
            className="p-1 rounded hover:bg-[var(--hover-bg)]"
            style={{ color: "var(--text-tertiary)" }}
            aria-label="刪除此子任務"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
      <div className="flex gap-2">
        <input
          ref={subtaskInputRef}
          type="text"
          value={subtaskInputValue}
          onChange={(e) => setSubtaskInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (!isComposingKey(e) && e.key === "Enter") {
              e.preventDefault();
              addSubTask();
            }
          }}
          placeholder="新增子任務…（貼網址會自動變連結）"
          className="input flex-1"
          style={{ fontSize: 16, padding: "8px 12px" }}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={addSubTask}
          aria-label="新增子任務"
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

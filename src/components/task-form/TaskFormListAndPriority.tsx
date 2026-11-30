"use client";

import type { CSSProperties } from "react";
import { AlertCircle } from "lucide-react";
import type { Priority, TaskList } from "@/lib/types";
import { EisenhowerQuadrantGrid } from "../EisenhowerQuadrantGrid";
import { getEisenhowerVisual } from "@/lib/eisenhower";

export interface TaskFormListAndPriorityProps {
  listId: string | undefined;
  onChangeListId: (next: string | undefined) => void;
  lists: TaskList[];
  priority: Priority;
  onChangePriority: (next: Priority) => void;
  dueDate: string;
  selectStyle: CSSProperties;
}

/**
 * TaskFormListAndPriority — 清單選擇器 + 艾森豪四象限優先級 + 24h 緊急提示
 */
export function TaskFormListAndPriority({
  listId,
  onChangeListId,
  lists,
  priority,
  onChangePriority,
  dueDate,
  selectStyle,
}: TaskFormListAndPriorityProps) {
  const urgentHint = (() => {
    if (!dueDate || priority === "do-now") return null;
    const eisen = getEisenhowerVisual({ priority, dueDate });
    return eisen.isUrgent ? eisen : null;
  })();

  return (
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label
          className="block mb-2 text-[13px] font-medium"
          style={{ color: "var(--text-secondary)" }}
        >
          清單
        </label>
        <select
          value={listId || ""}
          onChange={(e) => onChangeListId(e.target.value || undefined)}
          className="input cursor-pointer"
          style={selectStyle}
        >
          <option value="">無清單</option>
          {lists.map((l) => (
            <option key={l.id} value={l.id}>
              {l.icon} {l.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label
            className="text-[13px] font-medium"
            style={{ color: "var(--text-secondary)" }}
          >
            優先級
          </label>
          <span
            className="text-[11px] font-medium px-1.5 py-0.5 rounded-md"
            style={{
              background: "var(--surface-muted)",
              color: "var(--text-tertiary)",
            }}
            title="艾森豪矩陣：區分重要與緊急，減少決策疲勞"
          >
            艾森豪
          </span>
        </div>

        <EisenhowerQuadrantGrid priority={priority} onChange={onChangePriority} />

        {urgentHint && (
          <div
            className="mt-2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px]"
            style={{
              background: `${urgentHint.color}12`,
              color: urgentHint.color,
              border: `1px solid ${urgentHint.color}30`,
            }}
          >
            <AlertCircle className="w-3 h-3 flex-shrink-0" aria-hidden="true" />
            <span>截止在 24 小時內，建議改為「速辦」</span>
            <button
              type="button"
              onClick={() => onChangePriority("do-now")}
              className="ml-auto px-1.5 py-0.5 rounded text-[11px] font-medium transition-colors hover:opacity-80"
              style={{ background: urgentHint.color, color: "var(--brand-foreground)" }}
            >
              升級
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

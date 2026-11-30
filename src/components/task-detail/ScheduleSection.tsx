"use client";

import { Timer } from "lucide-react";
import type { Task } from "@/lib/types";
import { TaskDateRangeField } from "@/components/TaskDateRangeField";
import { formatOutputLabel } from "@/lib/outputCount";
import { SLOT_DURATION_LABEL } from "@/lib/slotCopy";

export interface ScheduleSectionProps {
  task: Task;
  startDate: string;
  dueDate: string;
  dueTime: string;
  outputTargetCount: string;
  outputTargetUnit: string;
  durationMinutes: string;
  onDatesChange: (startDate: string, dueDate: string) => void;
  onClearDates: () => void;
  onDueTimeChange: (value: string) => void;
  onOutputCountChange: (value: string) => void;
  onOutputUnitChange: (value: string) => void;
  onDurationChange: (value: string) => void;
  onIncrementOutput: () => void;
}

/**
 * ScheduleSection — 日期區間 / 具體時間 / 產出目標 / 專注時長
 */
export function ScheduleSection({
  task,
  startDate,
  dueDate,
  dueTime,
  outputTargetCount,
  outputTargetUnit,
  durationMinutes,
  onDatesChange,
  onClearDates,
  onDueTimeChange,
  onOutputCountChange,
  onOutputUnitChange,
  onDurationChange,
  onIncrementOutput,
}: ScheduleSectionProps) {
  return (
    <div className="space-y-3">
      <TaskDateRangeField
        startDate={startDate}
        dueDate={dueDate}
        resetKey={task.id}
        onChangeDates={onDatesChange}
        onClear={onClearDates}
      />
      <div>
        <div className="flex items-center gap-1.5 mb-2">
          <Timer className="w-3.5 h-3.5" style={{ color: "var(--text-tertiary)" }} />
          <label className="text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>
            具體時間
          </label>
        </div>
        <input
          type="time"
          value={dueTime}
          onChange={(e) => onDueTimeChange(e.target.value)}
          className="input cursor-pointer"
        />
      </div>
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <label className="text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>
            產出目標
          </label>
          {task.outputTarget && (
            <div className="inline-flex items-center gap-1.5">
              <span className="text-[11px] tabular-nums" style={{ color: "var(--text-tertiary)" }}>
                {formatOutputLabel(task.outputCount, task.outputTarget)}
              </span>
              <button
                type="button"
                onClick={onIncrementOutput}
                className="px-2 py-0.5 rounded-lg text-[11px] font-medium transition-colors hover:bg-[var(--surface-hover)]"
                style={{ color: "var(--text-secondary)" }}
                aria-label="產出加一"
              >
                ＋1
              </button>
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input
            type="number"
            min={1}
            max={999}
            value={outputTargetCount}
            onChange={(e) => onOutputCountChange(e.target.value)}
            placeholder="數量（選填）"
            className="input"
          />
          <input
            type="text"
            maxLength={8}
            value={outputTargetUnit}
            onChange={(e) => onOutputUnitChange(e.target.value)}
            placeholder="張 / 行 / 位"
            className="input"
          />
        </div>
      </div>
      <div>
        <div className="flex items-center gap-1.5 mb-2">
          <Timer className="w-3.5 h-3.5" style={{ color: "var(--text-tertiary)" }} />
          <label className="text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>
            {SLOT_DURATION_LABEL}
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input
            type="number"
            min={1}
            max={1440}
            value={durationMinutes}
            onChange={(e) => onDurationChange(e.target.value)}
            placeholder="分鐘（選填）"
            className="input"
          />
          <div className="flex items-center text-[12px]" style={{ color: "var(--text-tertiary)" }}>
            填了才會顯示「幾點到幾點」
          </div>
        </div>
      </div>
    </div>
  );
}

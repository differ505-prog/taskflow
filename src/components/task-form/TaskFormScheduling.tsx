"use client";

import { TaskDateRangeField } from "@/components/TaskDateRangeField";
import { SLOT_DURATION_LABEL } from "@/lib/slotCopy";

export interface TaskFormSchedulingProps {
  startDate: string;
  dueDate: string;
  dueTime: string;
  outputTargetCount: string;
  outputTargetUnit: string;
  durationMinutes: string;
  resetKey: string;
  onChangeDates: (start: string, due: string) => void;
  onClearDates: () => void;
  onChangeDueTime: (v: string) => void;
  onChangeOutputCount: (v: string) => void;
  onChangeOutputUnit: (v: string) => void;
  onChangeDuration: (v: string) => void;
}

/**
 * TaskFormScheduling — 日期區間 + 具體時間 + 產出目標 + 時長
 *
 * 方案 2A：預設單日 1 格，按需展開跨日。
 */
export function TaskFormScheduling({
  startDate,
  dueDate,
  dueTime,
  outputTargetCount,
  outputTargetUnit,
  durationMinutes,
  resetKey,
  onChangeDates,
  onClearDates,
  onChangeDueTime,
  onChangeOutputCount,
  onChangeOutputUnit,
  onChangeDuration,
}: TaskFormSchedulingProps) {
  return (
    <div className="space-y-3">
      <TaskDateRangeField
        startDate={startDate}
        dueDate={dueDate}
        resetKey={resetKey}
        onChangeDates={onChangeDates}
        onClear={onClearDates}
      />
      <div>
        <label
          className="block mb-2 text-[13px] font-medium"
          style={{ color: "var(--text-secondary)" }}
        >
          具體時間
        </label>
        <input
          type="time"
          value={dueTime}
          onChange={(e) => onChangeDueTime(e.target.value)}
          className="input cursor-pointer"
        />
      </div>
      <div>
        <label
          className="block mb-2 text-[13px] font-medium"
          style={{ color: "var(--text-secondary)" }}
        >
          產出目標
        </label>
        <div className="grid grid-cols-2 gap-3">
          <input
            type="number"
            min={1}
            max={999}
            value={outputTargetCount}
            onChange={(e) => onChangeOutputCount(e.target.value)}
            placeholder="數量（選填）"
            className="input"
          />
          <input
            type="text"
            maxLength={8}
            value={outputTargetUnit}
            onChange={(e) => onChangeOutputUnit(e.target.value)}
            placeholder="張 / 行 / 位"
            className="input"
          />
        </div>
      </div>
      <div>
        <label
          className="block mb-2 text-[13px] font-medium"
          style={{ color: "var(--text-secondary)" }}
        >
          {SLOT_DURATION_LABEL}
        </label>
        <div className="grid grid-cols-2 gap-3">
          <input
            type="number"
            min={1}
            max={1440}
            value={durationMinutes}
            onChange={(e) => onChangeDuration(e.target.value)}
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

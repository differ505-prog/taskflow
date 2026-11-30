"use client";

import { Repeat } from "lucide-react";
import {
  RECURRENCE_OPTIONS,
  WEEKDAY_LABELS,
  SELECT_ARROW,
  describeRecurrence,
} from "./constants";

export interface TaskFormRecurrenceProps {
  recurrenceType: string;
  setRecurrenceType: (v: string) => void;
  recurrenceInterval: number;
  setRecurrenceInterval: (v: number) => void;
  recurrenceDaysOfWeek: number[];
  setRecurrenceDaysOfWeek: (v: number[]) => void;
  recurrenceDayOfMonth: number | undefined;
  setRecurrenceDayOfMonth: (v: number | undefined) => void;
  recurrenceWeekOfMonth: 1 | 2 | 3 | 4 | -1 | undefined;
  setRecurrenceWeekOfMonth: (v: 1 | 2 | 3 | 4 | -1 | undefined) => void;
  recurrenceWeekday: number | undefined;
  setRecurrenceWeekday: (v: number | undefined) => void;
  recurrenceEndDate: string;
  setRecurrenceEndDate: (v: string) => void;
  dueDate: string;
}

/**
 * TaskFormRecurrence — 重複規則選擇 + 人話即時預覽
 *
 * 支援：不重複／每天／每週（多選星期）／每月（幾號 或 第 N 個星期 X）／每年／自訂間隔。
 */
export function TaskFormRecurrence({
  recurrenceType,
  setRecurrenceType,
  recurrenceInterval,
  setRecurrenceInterval,
  recurrenceDaysOfWeek,
  setRecurrenceDaysOfWeek,
  recurrenceDayOfMonth,
  setRecurrenceDayOfMonth,
  recurrenceWeekOfMonth,
  setRecurrenceWeekOfMonth,
  recurrenceWeekday,
  setRecurrenceWeekday,
  recurrenceEndDate,
  setRecurrenceEndDate,
  dueDate,
}: TaskFormRecurrenceProps) {
  return (
    <div>
      <label
        className="block mb-2 text-[13px] font-medium"
        style={{ color: "var(--text-secondary)" }}
      >
        <Repeat className="w-3.5 h-3.5 inline mr-1" />
        重複
      </label>
      <select
        value={recurrenceType}
        onChange={(e) => setRecurrenceType(e.target.value)}
        className="input cursor-pointer"
        style={selectStyle}
      >
        {RECURRENCE_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      {recurrenceType === "weekly" && (
        <div className="flex gap-2 mt-3">
          {WEEKDAY_LABELS.map((label, i) => {
            const active = recurrenceDaysOfWeek.includes(i);
            return (
              <button
                key={i}
                type="button"
                onClick={() => {
                  if (active) {
                    setRecurrenceDaysOfWeek(recurrenceDaysOfWeek.filter((d) => d !== i));
                  } else {
                    setRecurrenceDaysOfWeek([...recurrenceDaysOfWeek, i]);
                  }
                }}
                className="w-9 h-9 rounded-xl text-[13px] font-medium transition-all"
                style={
                  active
                    ? { background: "var(--brand)", color: "var(--brand-foreground)" }
                    : { background: "var(--surface-hover)", color: "var(--text-secondary)" }
                }
                aria-label={`星期${label}`}
                aria-pressed={active}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {recurrenceType === "custom" && (
        <div className="flex items-center gap-2 mt-3">
          <span className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
            每隔
          </span>
          <input
            type="number"
            min={1}
            max={365}
            value={recurrenceInterval}
            onChange={(e) => setRecurrenceInterval(Math.max(1, parseInt(e.target.value) || 1))}
            className="input w-20 text-center"
            style={{ padding: "8px 4px" }}
          />
          <span className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
            天
          </span>
        </div>
      )}

      {recurrenceType === "monthly" && (
        <div className="mt-3 space-y-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setRecurrenceWeekOfMonth(undefined);
                setRecurrenceWeekday(undefined);
              }}
              className="flex-1 min-h-[44px] rounded-xl text-[13px] font-medium transition-colors"
              style={
                recurrenceWeekOfMonth === undefined
                  ? { background: "var(--brand-tint)", color: "var(--brand)" }
                  : { background: "var(--surface-hover)", color: "var(--text-secondary)" }
              }
            >
              每月幾號
            </button>
            <button
              type="button"
              onClick={() => {
                setRecurrenceWeekOfMonth(recurrenceWeekOfMonth ?? 1);
                setRecurrenceWeekday(recurrenceWeekday ?? 6);
              }}
              className="flex-1 min-h-[44px] rounded-xl text-[13px] font-medium transition-colors"
              style={
                recurrenceWeekOfMonth !== undefined
                  ? { background: "var(--brand-tint)", color: "var(--brand)" }
                  : { background: "var(--surface-hover)", color: "var(--text-secondary)" }
              }
            >
              第 N 個星期 X
            </button>
          </div>

          {recurrenceWeekOfMonth === undefined ? (
            <div>
              <label
                className="block mb-1.5 text-[12px]"
                style={{ color: "var(--text-tertiary)" }}
              >
                每月幾號
              </label>
              <select
                value={recurrenceDayOfMonth ?? ""}
                onChange={(e) =>
                  setRecurrenceDayOfMonth(
                    e.target.value
                      ? Math.max(1, Math.min(31, parseInt(e.target.value)))
                      : undefined,
                  )
                }
                className="input cursor-pointer"
              >
                <option value="">沿用截止日</option>
                {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>
                    {d} 號
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label
                  className="block mb-1.5 text-[12px]"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  第幾個
                </label>
                <select
                  value={recurrenceWeekOfMonth}
                  onChange={(e) =>
                    setRecurrenceWeekOfMonth(parseInt(e.target.value, 10) as 1 | 2 | 3 | 4 | -1)
                  }
                  className="input min-h-[44px] cursor-pointer"
                >
                  <option value={1}>第 1 個</option>
                  <option value={2}>第 2 個</option>
                  <option value={3}>第 3 個</option>
                  <option value={4}>第 4 個</option>
                  <option value={-1}>最後一個</option>
                </select>
              </div>
              <div>
                <label
                  className="block mb-1.5 text-[12px]"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  星期幾
                </label>
                <div className="flex gap-1.5 flex-wrap">
                  {WEEKDAY_LABELS.map((label, i) => {
                    const active = recurrenceWeekday === i;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setRecurrenceWeekday(i)}
                        className="min-w-[44px] min-h-[44px] flex-1 rounded-xl text-[13px] font-medium transition-all"
                        style={
                          active
                            ? { background: "var(--brand)", color: "var(--brand-foreground)" }
                            : { background: "var(--surface-hover)", color: "var(--text-secondary)" }
                        }
                        aria-label={`星期${label}`}
                        aria-pressed={active}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {recurrenceType !== "none" && (
        <div className="mt-3">
          <label
            className="block mb-1.5 text-[12px]"
            style={{ color: "var(--text-tertiary)" }}
          >
            結束日期（選填）
          </label>
          <input
            type="date"
            value={recurrenceEndDate}
            onChange={(e) => setRecurrenceEndDate(e.target.value)}
            className="input"
          />
        </div>
      )}

      {recurrenceType !== "none" && (
        <p
          className="mt-2 text-[12px] px-3 py-2 rounded-xl flex items-center gap-2"
          style={{ background: "var(--surface-muted)", color: "var(--text-secondary)" }}
        >
          <Repeat
            className="w-3.5 h-3.5 flex-shrink-0"
            style={{ color: "var(--brand)" }}
            aria-hidden
          />
          <span>
            {describeRecurrence(
              recurrenceType,
              recurrenceInterval,
              recurrenceDaysOfWeek,
              recurrenceDayOfMonth,
              recurrenceWeekOfMonth,
              recurrenceWeekday,
            )}
            {dueDate && (
              <span style={{ color: "var(--text-tertiary)" }}>
                {" "}
                · 下次{" "}
                {(() => {
                  const d = new Date(dueDate + "T00:00:00");
                  return `${d.getMonth() + 1}/${d.getDate()}`;
                })()}
              </span>
            )}
          </span>
        </p>
      )}
    </div>
  );
}

const selectStyle = {
  appearance: "none" as const,
  backgroundImage: `url("${SELECT_ARROW}")`,
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 10px center",
  backgroundSize: "16px",
  paddingRight: "36px",
};

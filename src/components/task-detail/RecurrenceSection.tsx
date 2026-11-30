"use client";

import { Repeat } from "lucide-react";
import type { Recurrence } from "@/lib/types";
import {
  RECURRENCE_OPTIONS,
  SELECT_ARROW,
  WEEKDAY_LABELS,
  describeRecurrence,
} from "./constants";

export interface RecurrenceSectionProps {
  recurrenceType: string;
  recurrenceInterval: number;
  recurrenceDaysOfWeek: number[];
  recurrenceDayOfMonth: number | undefined;
  recurrenceWeekOfMonth: 1 | 2 | 3 | 4 | -1 | undefined;
  recurrenceWeekday: number | undefined;
  recurrenceEndDate: string;
  dueDate: string;
  completedCount: number;
  onTypeChange: (value: string) => void;
  onIntervalChange: (value: number) => void;
  onToggleDayOfWeek: (day: number) => void;
  onDayOfMonthChange: (value: number | undefined) => void;
  onWeekOfMonthChange: (value: 1 | 2 | 3 | 4 | -1 | undefined) => void;
  onWeekdayChange: (value: number | undefined) => void;
  onEndDateChange: (value: string) => void;
}

const selectStyle = {
  appearance: "none" as const,
  backgroundImage: `url("${SELECT_ARROW}")`,
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 10px center",
  backgroundSize: "16px",
  paddingRight: "36px",
};

/**
 * RecurrenceSection — 重複規則區塊（每天／每週／每月／每年／自訂間隔）
 */
export function RecurrenceSection({
  recurrenceType,
  recurrenceInterval,
  recurrenceDaysOfWeek,
  recurrenceDayOfMonth,
  recurrenceWeekOfMonth,
  recurrenceWeekday,
  recurrenceEndDate,
  dueDate,
  completedCount,
  onTypeChange,
  onIntervalChange,
  onToggleDayOfWeek,
  onDayOfMonthChange,
  onWeekOfMonthChange,
  onWeekdayChange,
  onEndDateChange,
}: RecurrenceSectionProps) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-2">
        <Repeat className="w-3.5 h-3.5" style={{ color: "var(--text-tertiary)" }} />
        <label className="text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>
          重複
        </label>
      </div>
      <select
        value={recurrenceType}
        onChange={(e) => onTypeChange(e.target.value)}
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
                onClick={() => onToggleDayOfWeek(i)}
                className="w-9 h-9 rounded-xl text-[13px] font-medium transition-all"
                style={
                  active
                    ? { background: "var(--brand)", color: "var(--brand-foreground)" }
                    : { background: "var(--surface-hover)", color: "var(--text-secondary)" }
                }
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
            onChange={(e) => onIntervalChange(Math.max(1, parseInt(e.target.value) || 1))}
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
          {/* 模式切換：按日期 / 按「第 N 個星期 X」 */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onWeekOfMonthChange(undefined);
                onWeekdayChange(undefined);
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
                onWeekOfMonthChange(recurrenceWeekOfMonth ?? 1);
                onWeekdayChange(recurrenceWeekday ?? 6);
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
                  onDayOfMonthChange(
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
              {!recurrenceDayOfMonth && dueDate && (
                <p className="mt-1.5 text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                  未指定時用當前截止日 {new Date(dueDate + "T00:00:00").getDate()}{" "}
                  號(短月份自動 clamp 到月底)
                </p>
              )}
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
                    onWeekOfMonthChange(parseInt(e.target.value, 10) as 1 | 2 | 3 | 4 | -1)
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
                        onClick={() => onWeekdayChange(i)}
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
          <label className="block mb-1.5 text-[12px]" style={{ color: "var(--text-tertiary)" }}>
            結束日期（選填）
          </label>
          <input
            type="date"
            value={recurrenceEndDate}
            onChange={(e) => onEndDateChange(e.target.value)}
            className="input"
          />
        </div>
      )}

      {recurrenceType !== "none" && (
        <p
          className="mt-3 text-[12px] px-3 py-2 rounded-xl flex items-center gap-2"
          style={{ background: "var(--surface-muted)", color: "var(--text-secondary)" }}
        >
          <Repeat className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "var(--brand)" }} />
          <span>
            {describeRecurrence(
              recurrenceType,
              recurrenceInterval,
              recurrenceDaysOfWeek,
              recurrenceDayOfMonth,
              recurrenceWeekOfMonth,
              recurrenceWeekday,
            )}
            {completedCount > 0 && (
              <span style={{ color: "var(--text-tertiary)" }}>
                {" "}
                · 已完成 {completedCount} 次
              </span>
            )}
            {recurrenceEndDate && <> · 將於 {recurrenceEndDate} 結束</>}
          </span>
        </p>
      )}
    </div>
  );
}

export type { Recurrence };

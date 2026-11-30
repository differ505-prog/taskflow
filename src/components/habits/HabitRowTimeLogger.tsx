"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Clock } from "lucide-react";
import type { LastRecordedInfo } from "@/lib/habitBalance";

export interface HabitRowTimeLoggerProps {
  show: boolean;
  isArchived: boolean;
  todayMinutes: number;
  lastRecordedInfo: LastRecordedInfo | null;
  customMinutesInput: string;
  onCustomInputChange: (value: string) => void;
  onLogTime: (minutes: number) => void;
  onClose: () => void;
}

/**
 * HabitRowTimeLogger — 補登專注時長面板（快捷膠囊 + 自訂輸入 + 上次記錄對照條）
 */
export function HabitRowTimeLogger({
  show,
  isArchived,
  todayMinutes,
  lastRecordedInfo,
  customMinutesInput,
  onCustomInputChange,
  onLogTime,
  onClose,
}: HabitRowTimeLoggerProps) {
  const parsedCustom = parseInt(customMinutesInput, 10);

  const submitCustom = () => {
    if (Number.isFinite(parsedCustom) && parsedCustom > 0) {
      onLogTime(parsedCustom);
      onCustomInputChange("");
    }
  };

  return (
    <AnimatePresence>
      {show && !isArchived && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="overflow-hidden mt-2 p-2.5 rounded-xl border"
          style={{
            background: "var(--surface-hover)",
            borderColor: "var(--border)",
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-medium" style={{ color: "var(--text-secondary)" }}>
              ⏱️ 補登執行時間（直接累加至今日）
            </span>
            <button
              type="button"
              onClick={onClose}
              className="text-[11px] hover:opacity-100 opacity-60 transition-opacity"
              style={{ color: "var(--text-tertiary)" }}
            >
              關閉
            </button>
          </div>

          {/* ── 上次記錄對照條（防止忘記記錄導致累計失準） ── */}
          <div
            className="flex items-center justify-between px-2.5 py-1.5 mb-2.5 rounded-lg text-[11px] border flex-wrap gap-1.5"
            style={{
              background: "var(--surface)",
              borderColor: "var(--border)",
            }}
          >
            <div className="flex items-center gap-1.5 flex-wrap">
              <Clock className="w-3.5 h-3.5" style={{ color: "var(--brand)" }} />
              <span className="font-medium" style={{ color: "var(--text-secondary)" }}>
                上次記錄：
              </span>
              {lastRecordedInfo ? (
                <>
                  <span
                    className="font-mono tabular-nums font-semibold"
                    style={{ color: "var(--brand)" }}
                  >
                    {lastRecordedInfo.dateAndTimeString}
                  </span>
                  {lastRecordedInfo.minutesLogged && lastRecordedInfo.minutesLogged > 0 ? (
                    <span
                      className="px-1.5 py-0.2 rounded text-[11px] font-medium"
                      style={{
                        background: "var(--brand-tint)",
                        color: "var(--brand)",
                      }}
                    >
                      +{lastRecordedInfo.minutesLogged}分
                    </span>
                  ) : null}
                  <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                    ({lastRecordedInfo.relativeText})
                  </span>
                </>
              ) : (
                <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                  今日尚未有記錄
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-[11px] ml-auto">
              <span style={{ color: "var(--text-tertiary)" }}>
                今日累計:{" "}
                <strong className="font-semibold" style={{ color: "var(--text-primary)" }}>
                  {todayMinutes}分
                </strong>
              </span>
              {/* ⚡ 智慧填入間隔：若距上次記錄在 5~360 分鐘內，提供一鍵填入 */}
              {lastRecordedInfo &&
                lastRecordedInfo.isTargetDate &&
                lastRecordedInfo.elapsedMinutes >= 5 &&
                lastRecordedInfo.elapsedMinutes <= 360 && (
                  <button
                    type="button"
                    onClick={() => onCustomInputChange(String(lastRecordedInfo.elapsedMinutes))}
                    className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-[11px] font-medium transition-all hover:scale-105 active:scale-95 cursor-pointer"
                    style={{
                      background: "var(--brand-tint)",
                      color: "var(--brand)",
                      border: "1px dashed var(--brand)",
                    }}
                    title={`點擊自動將自訂欄填入 ${lastRecordedInfo.elapsedMinutes} 分鐘（距上次記錄時間）`}
                  >
                    ⚡ 填入距上次 {lastRecordedInfo.elapsedMinutes} 分
                  </button>
                )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {([10, 15, 25, 30, 45, 60] as const).map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => onLogTime(mins)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all hover:scale-105 active:scale-95 cursor-pointer"
                style={{
                  background: "var(--brand-tint)",
                  color: "var(--brand)",
                }}
                title={`補登 ${mins} 分鐘`}
              >
                +{mins}分
              </button>
            ))}

            {/* 自訂數字輸入 */}
            <div className="flex items-center gap-1 ml-auto">
              <input
                type="number"
                min="1"
                max="720"
                value={customMinutesInput}
                onChange={(e) => onCustomInputChange(e.target.value)}
                placeholder="自訂"
                className="w-14 px-2 py-1 rounded-lg text-[11px] border bg-[var(--surface)] text-center outline-none focus:border-[var(--brand)] font-mono"
                style={{
                  color: "var(--text-primary)",
                  borderColor: "var(--border)",
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && customMinutesInput) {
                    e.preventDefault();
                    submitCustom();
                  }
                }}
              />
              <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                分
              </span>
              <button
                type="button"
                disabled={!customMinutesInput || !(parsedCustom > 0)}
                onClick={submitCustom}
                className="inline-flex items-center justify-center min-h-[44px] sm:min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-medium disabled:opacity-40 transition-colors"
                style={{
                  background: "var(--brand)",
                  color: "var(--brand-foreground)",
                }}
              >
                登錄
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

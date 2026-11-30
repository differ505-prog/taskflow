"use client";

import { Clock, NotebookPen } from "lucide-react";
import type { HabitBalance, LastRecordedInfo } from "@/lib/habitBalance";
import { formatBalanceChip } from "@/lib/habitBalance";

export interface HabitRowStatsProps {
  /** 選取日期標籤（今日 或 M/D） */
  durationLabel: string;
  todayMinutes: number;
  totalHistoryMinutes: number;
  formatDuration: (minutes: number) => string;
  lastRecordedInfo: LastRecordedInfo | null;
  balanceInfo: HabitBalance | null;
  balance: number;
  isArchived: boolean;
  savedNote: string;
  showTimeLogger: boolean;
  showNoteEditor: boolean;
  onToggleTimeLogger: () => void;
  onToggleNoteEditor: () => void;
  /** 結餘為負時點擊「還差 N 分」→ 直接開啟補登面板 */
  onOpenTimeLogger: () => void;
  canLogTime: boolean;
  canSaveNote: boolean;
}

/**
 * HabitRowStats — 雙維度時長徽章列（今日專注 · 歷史累計 · 上次記錄 · 累積目標結餘）
 */
export function HabitRowStats({
  durationLabel,
  todayMinutes,
  totalHistoryMinutes,
  formatDuration,
  lastRecordedInfo,
  balanceInfo,
  balance,
  isArchived,
  savedNote,
  showTimeLogger,
  showNoteEditor,
  onToggleTimeLogger,
  onToggleNoteEditor,
  onOpenTimeLogger,
  canLogTime,
  canSaveNote,
}: HabitRowStatsProps) {
  return (
    <>
      <div
        className="flex items-center gap-2 mt-1.5 text-[11px] tabular-nums whitespace-nowrap flex-wrap"
        style={{ color: "var(--text-tertiary)" }}
      >
        <span
          style={{ opacity: todayMinutes > 0 ? 0.9 : 0.55 }}
          title={`${durationLabel}專注時長（本日投入 ${todayMinutes} 分鐘）`}
        >
          {durationLabel} {formatDuration(todayMinutes)}
        </span>
        <span style={{ opacity: 0.4 }}>·</span>
        <span
          style={{ opacity: totalHistoryMinutes > 0 ? 0.9 : 0.55 }}
          title={`歷史累計專注時長（${totalHistoryMinutes} 分鐘）`}
        >
          歷史累計 {formatDuration(totalHistoryMinutes)}
        </span>

        {/* ── 上次記錄時間膠囊 ───────────────────────────────────── */}
        {lastRecordedInfo && (
          <>
            <span style={{ opacity: 0.4 }}>·</span>
            <span
              className="inline-flex items-center gap-1 font-medium transition-colors"
              style={{
                color: lastRecordedInfo.isTargetDate ? "var(--brand)" : "var(--text-tertiary)",
                opacity: lastRecordedInfo.isTargetDate ? 0.9 : 0.7,
              }}
              title={lastRecordedInfo.tooltip}
            >
              <Clock className="w-2.5 h-2.5 opacity-70" />
              上次 {lastRecordedInfo.badgeText}
            </span>
          </>
        )}

        {/* 補登入口按鈕 */}
        {!isArchived && canLogTime && (
          <>
            <span style={{ opacity: 0.4 }}>·</span>
            <button
              type="button"
              onClick={onToggleTimeLogger}
              className="px-1.5 py-0.5 rounded text-[11px] font-medium transition-all hover:bg-[var(--brand-tint)] hover:text-[var(--brand)]"
              style={{
                color: showTimeLogger ? "var(--brand)" : "var(--text-tertiary)",
                background: showTimeLogger ? "var(--brand-tint)" : "transparent",
              }}
              aria-label="補登專注時長"
              title="手動記錄剛剛執行了多少時間"
            >
              ⏱️ 補登時長
            </button>
          </>
        )}

        {/* ── 復盤筆記入口（所有習慣可用）────────────────── */}
        {!isArchived && canSaveNote && (
          <>
            <span style={{ opacity: 0.4 }}>·</span>
            <button
              type="button"
              onClick={onToggleNoteEditor}
              className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[32px] px-1.5 py-0.5 rounded text-[11px] font-medium transition-all hover:bg-[var(--brand-tint)] hover:text-[var(--brand)]"
              style={{
                color: showNoteEditor || savedNote ? "var(--brand)" : "var(--text-tertiary)",
                background: showNoteEditor ? "var(--brand-tint)" : "transparent",
              }}
              aria-label={savedNote ? "查看復盤筆記" : "寫下復盤筆記"}
              title="今天做了什麼決定 → 結果 → 下次怎麼改"
            >
              <NotebookPen className="w-3 h-3" aria-hidden="true" />
              復盤筆記
              {savedNote && (
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ background: "var(--brand)" }}
                  aria-hidden="true"
                />
              )}
            </button>
          </>
        )}

        {/* ── 累積目標池結餘膠囊 ─────────────────────────────────── */}
        {balanceInfo && (
          <>
            <span style={{ opacity: 0.4 }}>·</span>
            {balance >= 0 ? (
              <span
                className="px-1.5 py-0.5 rounded text-[11px] font-medium tabular-nums whitespace-nowrap"
                style={{
                  color: "var(--brand)",
                  background: "var(--brand-tint)",
                }}
                aria-label={`累積目標結餘 ${balance} 分鐘`}
                title={`累計投入 ${balanceInfo.invested} 分 − 目標 ${balanceInfo.target} 分（起算 ${balanceInfo.days} 天）`}
              >
                {formatBalanceChip(balance)}
              </span>
            ) : (
              <button
                type="button"
                onClick={onOpenTimeLogger}
                disabled={isArchived}
                className="px-1.5 py-0.5 rounded text-[11px] font-medium tabular-nums whitespace-nowrap transition-all hover:bg-[var(--brand-tint)] hover:text-[var(--brand)] disabled:cursor-not-allowed disabled:hover:bg-transparent"
                style={{
                  color: "var(--text-tertiary)",
                  background: "transparent",
                  border: "1px dashed var(--border)",
                }}
                aria-label={`還差 ${Math.abs(balance)} 分鐘達標，點擊補登時長`}
                title={`累計投入 ${balanceInfo.invested} 分 − 目標 ${balanceInfo.target} 分（起算 ${balanceInfo.days} 天）· 點擊補登`}
              >
                {formatBalanceChip(balance)}
              </button>
            )}
          </>
        )}
      </div>

      {/* ── 已存復盤筆記單行預覽（面板收合時）────────────── */}
      {savedNote && !showNoteEditor && (
        <p
          className="mt-1.5 flex items-center gap-1 text-[11px] min-w-0"
          style={{ color: "var(--text-tertiary)" }}
        >
          <NotebookPen className="w-3 h-3 flex-shrink-0" aria-hidden="true" />
          <span className="truncate" title={savedNote}>
            {savedNote}
          </span>
        </p>
      )}
    </>
  );
}

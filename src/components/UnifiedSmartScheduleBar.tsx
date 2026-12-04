"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { Sparkles, RotateCcw, X, CheckCheck } from "lucide-react";
import { DAILY_CAP_OPTIONS } from "@/lib/smartReschedule";

export interface UnifiedSmartScheduleBarProps {
  selectedCount: number;
  lostCount: number;
  unpickedLostCount: number;
  dailyCap: number;
  onChangeDailyCap: (cap: number) => void;
  onSelectAllLost: () => void;
  onReset: () => void;
  onConfirm: () => void;
  onClose: () => void;
  /** 若外層已包在卡片內（如無失物時的尚未排期），可省略外框與底距 */
  embedded?: boolean;
}

/**
 * UnifiedSmartScheduleBar — 失物招領與尚未排期共用的單一智能排程控制條
 *
 * 解決雙系統割裂感：全頁永遠只出現一條控制條與一組「每天最多 2/3/4 件」設定，
 * 讓兩區的優先序 1→2→3 共算剩餘空檔、絕不撞車。
 */
export function UnifiedSmartScheduleBar({
  selectedCount,
  lostCount,
  unpickedLostCount,
  dailyCap,
  onChangeDailyCap,
  onSelectAllLost,
  onReset,
  onConfirm,
  onClose,
  embedded = false,
}: UnifiedSmartScheduleBarProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  const headerContent = (
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
      <div className="flex items-center gap-2 min-w-0">
        <Sparkles
          className="h-4 w-4 flex-shrink-0"
          style={{ color: "var(--brand)" }}
          aria-hidden
        />
        <span
          className="text-sm font-medium flex-shrink-0"
          style={{ color: "var(--text-primary)" }}
        >
          智能排程模式
        </span>
        <span
          className="text-xs truncate"
          style={{ color: "var(--text-tertiary)" }}
          aria-live="polite"
        >
          {selectedCount > 0
            ? `· 已選 ${selectedCount} 件（跨區依序配額）`
            : lostCount > 0
              ? "· 點失物或未排期標題標記 1→2→3，一起配額"
              : "· 點標題標記 1→2→3 挑進這週排程"}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 flex-shrink-0">
        {/* 每日上限切換器（清楚標註單位：每天最多 X 件） */}
        <div
          className="inline-flex items-center rounded-full border p-0.5 shadow-sm"
          style={{ background: "var(--surface)", borderColor: "var(--border)" }}
          role="group"
          aria-label="每天最多排入幾件硬排程"
          title="設定每天最多承載幾件硬排程，滿了自動往後順延"
        >
          <span className="px-1.5 text-[11px]" style={{ color: "var(--text-tertiary)" }}>
            每天最多
          </span>
          {DAILY_CAP_OPTIONS.map((cap) => {
            const active = dailyCap === cap;
            return (
              <button
                key={cap}
                type="button"
                onClick={() => onChangeDailyCap(cap)}
                aria-pressed={active}
                className="min-w-[30px] h-[28px] sm:min-w-[24px] sm:h-[22px] rounded-full px-1.5 text-[11px] font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
                style={
                  active
                    ? { background: "var(--brand)", color: "var(--brand-foreground)" }
                    : { color: "var(--text-secondary)" }
                }
              >
                {cap}
              </button>
            );
          })}
          <span className="pr-1.5 pl-0.5 text-[11px]" style={{ color: "var(--text-tertiary)" }}>
            件
          </span>
        </div>

        {/* 快速全選失物（僅在有未選失物時顯示） */}
        {unpickedLostCount > 0 && (
          <button
            type="button"
            onClick={onSelectAllLost}
            className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs shadow-sm transition-colors hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
            style={{
              background: "var(--surface)",
              color: "var(--text-secondary)",
              borderColor: "var(--border)",
            }}
            title={`將所有 ${lostCount} 項失物招領任務一併加入排程佇列`}
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden />
            <span>全選失物 ({lostCount})</span>
          </button>
        )}

        {/* 重置（僅在有選取時顯示） */}
        {selectedCount > 0 && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
            style={{
              background: "var(--surface)",
              color: "var(--text-secondary)",
              borderColor: "var(--border)",
            }}
            title="清除所有已選順序"
          >
            <RotateCcw className="h-3 w-3" aria-hidden />
            重置
          </button>
        )}

        {/* 主 CTA：統一送出跨區選取的任務 */}
        <button
          type="button"
          onClick={onConfirm}
          disabled={selectedCount === 0}
          className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium shadow-sm transition-all duration-200 ease-out active:scale-[0.97] disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
          style={{ background: "var(--brand)", color: "var(--brand-foreground)" }}
          title={`依 1→2→3 順序排入未來空檔，每天最多 ${dailyCap} 件`}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden />
          <span>排入所選 ({selectedCount})</span>
        </button>

        {/* 結束 */}
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
          style={{
            background: "var(--surface)",
            color: "var(--text-secondary)",
            borderColor: "var(--border)",
          }}
          title="退出智能排程模式 (Esc)"
        >
          <X className="h-3 w-3" aria-hidden />
          結束
        </button>
      </div>
    </div>
  );

  if (embedded) {
    return headerContent;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="mb-3 overflow-hidden rounded-2xl border shadow-sm"
      style={{
        background: "var(--brand-tint)",
        borderColor: "var(--border)",
      }}
      role="region"
      aria-label="統一智能排程控制條"
    >
      {headerContent}
    </motion.div>
  );
}

export default UnifiedSmartScheduleBar;

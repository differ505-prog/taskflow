"use client";

import { CheckCircle2, Circle, Edit3, Moon, Trash2, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";
import type { Habit } from "@/lib/types";

export interface HabitCheckButtonProps {
  habit: Habit;
  isArchived: boolean;
  isChecked: boolean;
  todayMinutes: number;
  onCheckin: () => void;
}

/**
 * HabitCheckButton — 打卡圓鈕（獨立抽出以便主列檔案瘦身）
 */
export function HabitCheckButton({
  habit,
  isArchived,
  isChecked,
  todayMinutes,
  onCheckin,
}: HabitCheckButtonProps) {
  return (
    <button
      onClick={() => {
        if (typeof navigator !== "undefined" && navigator?.vibrate) {
          try {
            navigator.vibrate(15);
          } catch {}
        }
        onCheckin();
      }}
      disabled={isArchived}
      className="flex-shrink-0 mt-0.5 transition-transform hover:scale-110 active:scale-90 disabled:hover:scale-100 disabled:cursor-not-allowed group"
      aria-label={
        isArchived
          ? "已封存"
          : isChecked
            ? `取消打卡（${todayMinutes > 0 ? `本日投入 ${todayMinutes} 分鐘` : "已完成"}）`
            : `完成打卡（${todayMinutes > 0 ? `已投入 ${todayMinutes} 分鐘` : "點擊完成"}）`
      }
      title={
        isChecked
          ? `已完成打卡${todayMinutes > 0 ? ` · 本日已投入 ${todayMinutes} 分鐘` : ""} · 點擊取消`
          : `點擊打卡${todayMinutes > 0 ? `（目前已累積 ${todayMinutes} 分鐘）` : ""}`
      }
    >
      {isChecked ? (
        <motion.div
          initial={{ scale: 0.7 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 600, damping: 25 }}
        >
          <CheckCircle2 className="w-6 h-6" style={{ color: habit.color }} />
        </motion.div>
      ) : (
        <Circle
          className="w-6 h-6 group-hover:opacity-80 transition-opacity"
          style={{ color: "var(--text-tertiary)" }}
        />
      )}
    </button>
  );
}

export interface HabitRowHeaderProps {
  habit: Habit;
  isArchived: boolean;
  desc: string;
  onDescChange: (value: string) => void;
  onDescCommit: () => void;
  onToggleHeatmap: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onRestore?: () => void;
  onPause?: () => void;
  pauseMenuOpen?: boolean;
}

/**
 * HabitRowHeader — 習慣列的標題列：標題、行為描述輸入與操作按鈕
 */
export function HabitRowHeader({
  habit,
  isArchived,
  desc,
  onDescChange,
  onDescCommit,
  onToggleHeatmap,
  onEdit,
  onDelete,
  onRestore,
  onPause,
  pauseMenuOpen,
}: HabitRowHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-2">
      <div className="flex-1">
        <h3 className="text-[15px] font-medium" style={{ color: "var(--text-primary)" }}>
          {habit.title}
        </h3>
        <input
          type="text"
          value={desc}
          onChange={(e) => onDescChange(e.target.value)}
          onBlur={onDescCommit}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.currentTarget.blur();
            }
          }}
          placeholder="新增符合的行為 (例如: 慢跑、重訓...)"
          className="w-full bg-transparent outline-none text-[12px] mt-0.5 placeholder:opacity-50 transition-colors"
          style={{ color: "var(--text-tertiary)" }}
          disabled={isArchived}
        />
      </div>
      <div className="flex gap-1">
        {isArchived && onRestore ? (
          <button
            onClick={onRestore}
            className="px-2 py-1 rounded-lg text-[12px] font-medium hover:bg-[var(--brand-tint)] transition-colors"
            style={{ color: "var(--brand)" }}
            aria-label="還原習慣"
          >
            還原
          </button>
        ) : (
          <>
            <button
              onClick={onToggleHeatmap}
              className="p-1.5 rounded-lg hover:bg-[var(--hover-bg)] transition-colors"
              style={{ color: "var(--text-tertiary)" }}
              aria-label="顯示熱力圖"
            >
              <TrendingUp className="w-4 h-4" />
            </button>
            <button
              onClick={onEdit}
              className="p-1.5 rounded-lg hover:bg-[var(--hover-bg)] transition-colors"
              style={{ color: "var(--text-tertiary)" }}
              aria-label="編輯習慣"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            {onPause && (
              <button
                onClick={onPause}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg transition-colors"
                style={
                  pauseMenuOpen
                    ? { background: "var(--brand-tint)", color: "var(--brand)" }
                    : { color: "var(--text-tertiary)" }
                }
                onMouseEnter={(e) => {
                  if (!pauseMenuOpen) {
                    e.currentTarget.style.background = "var(--surface-hover)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!pauseMenuOpen) {
                    e.currentTarget.style.background = "";
                  }
                }}
                aria-label="休眠至…"
                title="休眠至…"
                aria-expanded={!!pauseMenuOpen}
                aria-haspopup="dialog"
              >
                <Moon className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onDelete}
              className="p-1.5 rounded-lg hover:bg-[var(--hover-bg)] transition-colors"
              style={{ color: "var(--text-tertiary)" }}
              aria-label="封存習慣"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

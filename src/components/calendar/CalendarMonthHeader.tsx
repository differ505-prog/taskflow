"use client";

import { format } from "date-fns";
import { zhTW } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";

export interface CalendarMonthHeaderProps {
  currentMonth: Date;
  prevMonth: () => void;
  nextMonth: () => void;
  resetMonth: () => void;
  onOpenTaskForm: () => void;
  /** mobile 專用：漢堡觸發器 */
  onOpenMobileSidebar?: () => void;
  /** 標題尺寸（mobile 用 text-[18px]、desktop 用 text-[18px]） */
  compact?: boolean;
}

/**
 * CalendarMonthHeader — 月視圖頁首（年月 + 上／下月 + 今天 + 新增任務）
 */
export function CalendarMonthHeader({
  currentMonth,
  prevMonth,
  nextMonth,
  resetMonth,
  onOpenTaskForm,
  onOpenMobileSidebar,
  compact,
}: CalendarMonthHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-4 md:mb-5 flex-shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        {onOpenMobileSidebar && (
          <button
            onClick={onOpenMobileSidebar}
            className="md:hidden p-2 rounded-xl press-effect touch-target flex-shrink-0"
            style={{ color: "var(--text-primary)", background: "var(--surface-muted)" }}
            aria-label="開啟側邊欄"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 4.5h14M2 9h14M2 13.5h14"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}
        <h1
          className={`font-semibold truncate ${compact ? "text-[18px]" : "text-[18px]"}`}
          style={{ color: "var(--text-primary)" }}
        >
          {format(currentMonth, "yyyy 年 M 月", { locale: zhTW })}
        </h1>
        <span
          className="hidden sm:inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold flex-shrink-0"
          style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
          aria-label="日曆視圖定位為戰報"
          title="戰報：看見已排程的任務"
        >
          <svg
            aria-hidden
            width="10"
            height="10"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <path d="M14 2v6h6" />
            <path d="M16 13H8" />
            <path d="M16 17H8" />
            <path d="M10 9H8" />
          </svg>
          戰報
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={prevMonth}
          className="p-2 rounded-xl hover:bg-[var(--hover-bg)] transition-colors"
          style={{ color: "var(--text-secondary)" }}
          aria-label="上個月"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          onClick={resetMonth}
          className="px-3 py-1.5 rounded-xl text-[13px] font-medium hover:bg-[var(--hover-bg)] transition-colors"
          style={{ color: "var(--text-secondary)" }}
        >
          今天
        </button>
        <button
          onClick={nextMonth}
          className="p-2 rounded-xl hover:bg-[var(--hover-bg)] transition-colors"
          style={{ color: "var(--text-secondary)" }}
          aria-label="下個月"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
        {/* 新增任務 CTA — Calendar view 永遠有入口 */}
        <button
          type="button"
          onClick={onOpenTaskForm}
          className="p-2 rounded-xl hover:bg-[var(--hover-bg)] transition-colors"
          style={{ color: "var(--brand)" }}
          aria-label="新增任務"
          title="新增任務"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

/**
 * CalendarWeekdayHeader — 星期標題列
 */
export function CalendarWeekdayHeader() {
  return (
    <div className="grid grid-cols-7 mb-2">
      {["日", "一", "二", "三", "四", "五", "六"].map((d, i) => (
        <div
          key={d}
          className="text-center text-[12px] font-medium py-2"
          style={{
            color: i === 0 || i === 6 ? "var(--status-danger)" : "var(--text-tertiary)",
          }}
        >
          {d}
        </div>
      ))}
    </div>
  );
}

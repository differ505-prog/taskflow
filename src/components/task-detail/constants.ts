/**
 * task-detail/constants — 任務詳情面板共用常數與重複規則描述
 */

export const DEBOUNCE_MS = 300; // 詳情面板欄位 debounce 寫入（TickTick 直覺：輸入即回饋、300ms 內不重複寫入）

export const RECURRENCE_OPTIONS = [
  { label: "不重複", value: "none" },
  { label: "每天", value: "daily" },
  { label: "每週", value: "weekly" },
  { label: "每月", value: "monthly" },
  { label: "每年", value: "yearly" },
  { label: "自訂間隔", value: "custom" },
];

export const WEEKDAY_LABELS = ["日", "一", "二", "三", "四", "五", "六"];

export const SELECT_ARROW =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='%23999' strokeLinecap='round' strokeLinejoin='round' strokeWidth='1.5' d='m6 8 4 4 4-4'/%3E%3C/svg%3E";

/**
 * 把 recurrence 參數組成人話摘要(給 detail panel recurrence 區塊底部用)
 * 例:"每 1 天"、"每 2 週(三、五)"、"每月 15 號"、"每月第 1 個週六"、"每月最後一個週六"、"每年 8 月"
 */
export function describeRecurrence(
  type: string,
  interval: number,
  daysOfWeek: number[],
  dayOfMonth: number | undefined,
  weekOfMonth?: 1 | 2 | 3 | 4 | -1,
  weekday?: number,
): string {
  if (type === "none") return "不重複";
  if (type === "daily") {
    return interval === 1 ? "每天" : `每 ${interval} 天`;
  }
  if (type === "weekly") {
    const intervalText = interval === 1 ? "每週" : `每 ${interval} 週`;
    if (daysOfWeek.length === 0) return intervalText;
    const days = daysOfWeek
      .slice()
      .sort((a, b) => a - b)
      .map((d) => WEEKDAY_LABELS[d])
      .join("、");
    return `${intervalText}(${days})`;
  }
  if (type === "monthly") {
    // 「每月第 N 個星期 X」優先於 dayOfMonth
    if (weekOfMonth !== undefined && weekday !== undefined) {
      const dayLabel = WEEKDAY_LABELS[((weekday % 7) + 7) % 7];
      const nthLabel = weekOfMonth === -1 ? "最後一個" : `第 ${weekOfMonth} 個`;
      return `每月${nthLabel}週${dayLabel}`;
    }
    return dayOfMonth ? `每月 ${dayOfMonth} 號` : interval === 1 ? "每月" : `每 ${interval} 個月`;
  }
  if (type === "yearly") {
    return interval === 1 ? "每年" : `每 ${interval} 年`;
  }
  if (type === "custom") {
    return `每 ${interval} 天`;
  }
  return "重複";
}

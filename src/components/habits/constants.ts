import type { Habit } from "@/lib/types";

/**
 * habits/constants — 習慣模組共用常數與型別
 */

export const HABIT_COLORS = [
  "#4F6AF5",
  "#EC4899",
  "#EF4444",
  "#F97316",
  "#EAB308",
  "#22C55E",
  "#14B8A6",
  "#06B6D4",
  "#636366",
];

export const WEEKDAY_LABELS = ["日", "一", "二", "三", "四", "五", "六"];

export const MONTH_NAMES = [
  "1月", "2月", "3月", "4月", "5月", "6月",
  "7月", "8月", "9月", "10月", "11月", "12月",
];

export interface HabitFormData {
  title: string;
  frequency: Habit["frequency"];
  color: string;
  daysOfWeek: number[];
  targetCount: number;
  description: string;
  /** 每日投入目標（分鐘），0 = 不啟用累積目標池 */
  dailyTargetMinutes: number;
}

export const EMPTY_HABIT_FORM: HabitFormData = {
  title: "",
  frequency: "daily",
  color: HABIT_COLORS[0],
  daysOfWeek: [],
  targetCount: 1,
  description: "",
  dailyTargetMinutes: 0,
};

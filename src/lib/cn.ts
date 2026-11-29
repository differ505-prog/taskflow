import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * cn — Tailwind class 合併工具
 *
 * clsx 負責條件式 class 組裝（陣列 / 物件 / 字串），
 * tailwind-merge 負責同族 utility 覆蓋（後者勝出），
 * 避免 `p-2 p-4` 這類互相覆蓋的 class 同時出現。
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

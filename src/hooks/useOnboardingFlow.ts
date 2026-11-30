"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * useOnboardingFlow — 新手引導單一狀態機
 *
 * 問題：專案原本有 4 套彼此獨立的引導機制（Onboarding / OnboardingTask /
 * Day1Guide / ZenFirstVisitGuide），各自讀寫自己的 localStorage flag，
 * 導致使用者可能同時看到 2 個以上的引導（例如 Onboarding 遮罩 + Day1 Guide 卡片）。
 *
 * 解法：把所有引導的「完成狀態」收斂到本 hook，以互斥優先順序決定當下
 * 最多只有 1 個引導可見：
 *
 *   onboarding → onboarding_tasks → day1_guide → zen_first_visit → done
 *
 * 每個引導元件只需問 `shouldShow("xxx")`，即可知道自己該不該顯示，
 * 不需要各自判斷「別的引導是不是也開著」。
 *
 * 所有 flag 皆為 per-user（`uid`），訪客模式（無 uid）使用匿名前綴。
 */

export type OnboardingStage =
  | "onboarding"
  | "onboarding_tasks"
  | "day1_guide"
  | "zen_first_visit"
  | "done";

/** 互斥優先順序：index 越小優先級越高 */
export const ONBOARDING_STAGE_ORDER: readonly OnboardingStage[] = [
  "onboarding",
  "onboarding_tasks",
  "day1_guide",
  "zen_first_visit",
  "done",
] as const;

/** 各階段的 localStorage key 前綴（per-user 會再接 _${uid}） */
export const ONBOARDING_STORAGE_KEYS: Record<Exclude<OnboardingStage, "done">, string> = {
  onboarding: "taskflow_onboarding_v1_done",
  onboarding_tasks: "vibelist_onboarding_task_seen",
  day1_guide: "taskflow_day1_guide_done",
  zen_first_visit: "taskflow_zen_first_visit_done",
};

/** 完整流程完成時間戳（供回訪鉤子使用） */
export const ONBOARDING_COMPLETE_KEY = "taskflow_onboarding_complete_timestamp";
export const ONBOARDING_SYNC_EVENT = "taskflow:onboarding-flow-updated";

function storageKey(stage: Exclude<OnboardingStage, "done">, uid?: string | null): string {
  const prefix = ONBOARDING_STORAGE_KEYS[stage];
  return uid ? `${prefix}_${uid}` : prefix;
}

function readFlag(stage: Exclude<OnboardingStage, "done">, uid?: string | null): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(storageKey(stage, uid)) === "1";
  } catch {
    return false;
  }
}

function writeFlag(stage: Exclude<OnboardingStage, "done">, uid?: string | null): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey(stage, uid), "1");
    window.dispatchEvent(new CustomEvent(ONBOARDING_SYNC_EVENT));
  } catch {
    // localStorage 寫入失敗（隱私模式 / Quota）不阻塞流程
  }
}

/**
 * 計算目前應該要優先級最高的、尚未完成的階段。
 *
 * @param flags 各階段的完成狀態
 * @returns 第一個未完成的階段；若全數完成則為 "done"
 */
export function resolveNextStage(
  flags: Partial<Record<Exclude<OnboardingStage, "done">, boolean>>
): OnboardingStage {
  for (const stage of ONBOARDING_STAGE_ORDER) {
    if (stage === "done") break;
    if (!flags[stage]) return stage;
  }
  return "done";
}

export interface UseOnboardingFlowOptions {
  /** 目前登入者 uid；未登入時為 undefined（訪客模式） */
  uid?: string | null;
  /**
   * 使用者是否「已有任務」。
   * - onboarding：有任務即視為老用戶，自動完成（沿用原 Onboarding 自動隱藏邏輯）
   * - onboarding_tasks：PWA 教學任務只對「完全沒有任務的新用戶」有意義，
   *   有任務者視為不適用（否則會永久卡住後續引導）
   */
  hasTasks?: boolean;
  /** 額外的階段完成覆寫 */
  overrides?: Partial<Record<Exclude<OnboardingStage, "done">, boolean>>;
}

export interface UseOnboardingFlowReturn {
  /** 目前的階段（互斥優先順序下第一個未完成者） */
  stage: OnboardingStage;
  /** 指定階段是否為「當下唯一該顯示的引導」 */
  shouldShow: (stage: Exclude<OnboardingStage, "done">) => boolean;
  /** 標記某階段完成 */
  complete: (stage: Exclude<OnboardingStage, "done">) => void;
  /** 查詢某階段是否已完成 */
  isComplete: (stage: Exclude<OnboardingStage, "done">) => boolean;
  /** 重新讀取 localStorage（例如使用者狀態變化後） */
  refresh: () => void;
}

export function useOnboardingFlow(options: UseOnboardingFlowOptions = {}): UseOnboardingFlowReturn {
  const { uid, overrides, hasTasks } = options;
  const [flags, setFlags] = useState<Partial<Record<Exclude<OnboardingStage, "done">, boolean>>>({});

  const refresh = useCallback(() => {
    const next: Partial<Record<Exclude<OnboardingStage, "done">, boolean>> = {};
    for (const stage of ONBOARDING_STAGE_ORDER) {
      if (stage === "done") continue;
      next[stage] = readFlag(stage, uid);
    }
    setFlags(next);
  }, [uid]);

  // 首次 mount / uid 變化時讀取 flag，並跨元件同步同頁狀態切換
  useEffect(() => {
    refresh();
    if (typeof window === "undefined") return;
    const onSync = () => refresh();
    window.addEventListener(ONBOARDING_SYNC_EVENT, onSync);
    return () => window.removeEventListener(ONBOARDING_SYNC_EVENT, onSync);
  }, [refresh]);

  const complete = useCallback(
    (stage: Exclude<OnboardingStage, "done">) => {
      writeFlag(stage, uid);
      setFlags((prev) => ({ ...prev, [stage]: true }));
    },
    [uid]
  );

  const isComplete = useCallback(
    (stage: Exclude<OnboardingStage, "done">) => Boolean(flags[stage]),
    [flags]
  );

  const mergedFlags: Partial<Record<Exclude<OnboardingStage, "done">, boolean>> = { ...flags };
  if (hasTasks) {
    // 有任務 → 已是老用戶，onboarding 與 PWA 教學任務都不適用
    mergedFlags.onboarding = true;
    mergedFlags.onboarding_tasks = true;
  }
  Object.assign(mergedFlags, overrides ?? {});
  const stage = resolveNextStage(mergedFlags);

  const shouldShow = useCallback(
    (target: Exclude<OnboardingStage, "done">) => stage === target,
    [stage]
  );

  return { stage, shouldShow, complete, isComplete, refresh };
}

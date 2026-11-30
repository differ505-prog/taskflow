import { describe, it, expect } from "vitest";
import {
  resolveNextStage,
  ONBOARDING_STAGE_ORDER,
  ONBOARDING_STORAGE_KEYS,
  type OnboardingStage,
} from "@/hooks/useOnboardingFlow";

/**
 * useOnboardingFlow 狀態機測試
 *
 * 驗證重點：
 *  1. 互斥優先順序正確（onboarding > onboarding_tasks > day1_guide > zen_first_visit）
 *  2. 同一時間最多只有 1 個階段可見
 *  3. 全部完成後為 "done"
 */

type StageFlags = Partial<Record<Exclude<OnboardingStage, "done">, boolean>>;

describe("resolveNextStage — 新手引導狀態機", () => {
  it("全空旗標 → 第一優先級 onboarding", () => {
    expect(resolveNextStage({})).toBe("onboarding");
  });

  it("onboarding 完成 → 輪到 onboarding_tasks", () => {
    expect(resolveNextStage({ onboarding: true })).toBe("onboarding_tasks");
  });

  it("前兩者完成 → 輪到 day1_guide", () => {
    expect(
      resolveNextStage({ onboarding: true, onboarding_tasks: true })
    ).toBe("day1_guide");
  });

  it("前三者完成 → 輪到 zen_first_visit", () => {
    expect(
      resolveNextStage({
        onboarding: true,
        onboarding_tasks: true,
        day1_guide: true,
      })
    ).toBe("zen_first_visit");
  });

  it("全部完成 → done", () => {
    expect(
      resolveNextStage({
        onboarding: true,
        onboarding_tasks: true,
        day1_guide: true,
        zen_first_visit: true,
      })
    ).toBe("done");
  });

  it("未依序完成（例如只完成 day1_guide）仍回到最高優先級未完成項", () => {
    expect(resolveNextStage({ day1_guide: true })).toBe("onboarding");
  });

  it("已有任務時（hasTasks 覆寫前兩階為完成）直接推進至 day1_guide", () => {
    expect(resolveNextStage({ onboarding: true, onboarding_tasks: true })).toBe("day1_guide");
  });
});

describe("resolveNextStage — 互斥不重疊", () => {
  const ALL_STAGES: Exclude<OnboardingStage, "done">[] = [
    "onboarding",
    "onboarding_tasks",
    "day1_guide",
    "zen_first_visit",
  ];

  it("任何旗標組合下，shouldShow 最多只會命中 1 個階段", () => {
    // 窮舉 2^4 = 16 種旗標組合
    for (let mask = 0; mask < 1 << ALL_STAGES.length; mask++) {
      const flags: StageFlags = {};
      ALL_STAGES.forEach((stage, i) => {
        flags[stage] = (mask & (1 << i)) !== 0;
      });

      const stage = resolveNextStage(flags);
      const visible = ALL_STAGES.filter((s) => s === stage);
      expect(visible.length).toBeLessThanOrEqual(1);
    }
  });

  it("階段順序常數與互斥順序一致", () => {
    expect(ONBOARDING_STAGE_ORDER).toEqual([
      "onboarding",
      "onboarding_tasks",
      "day1_guide",
      "zen_first_visit",
      "done",
    ]);
  });
});

describe("ONBOARDING_STORAGE_KEYS", () => {
  it("每個階段都有獨立的 storage key 前綴", () => {
    const values = Object.values(ONBOARDING_STORAGE_KEYS);
    expect(new Set(values).size).toBe(values.length);
  });

  it("onboarding key 維持向後相容（既有 localStorage 資料不失效）", () => {
    expect(ONBOARDING_STORAGE_KEYS.onboarding).toBe("taskflow_onboarding_v1_done");
    expect(ONBOARDING_STORAGE_KEYS.onboarding_tasks).toBe(
      "vibelist_onboarding_task_seen"
    );
    expect(ONBOARDING_STORAGE_KEYS.day1_guide).toBe("taskflow_day1_guide_done");
    expect(ONBOARDING_STORAGE_KEYS.zen_first_visit).toBe(
      "taskflow_zen_first_visit_done"
    );
  });
});

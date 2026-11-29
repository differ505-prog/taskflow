/**
 * rhythmSettings.ts — 節奏設定的純函式正規化層（不含 React / 雲端依賴）
 *
 * 抽出成獨立模組的理由：
 *   1. `useRhythmSettings.ts` 帶 `"use client"` 且 import `AuthContext.tsx`（含 JSX），
 *      vitest 的 jsx transform 未啟用時無法 import → 純函式必須可獨立測試。
 *   2. 雲端 / localStorage / Agent API 三條資料來源共用同一套正規化，
 *      避免「某條路徑漏驗欄位」造成同步失步。
 */
import { parseHHmm } from "@/lib/rhythm";
import {
  DEFAULT_RHYTHM_SETTINGS,
  type CustomRhythmAnchor,
  type CustomTemplate,
  type CustomTemplateTask,
  type PausedPlanEntry,
  type Priority,
  type RhythmSettings,
} from "@/lib/types";

/** 自訂模板上限（單一帳號最多 20 套） */
export const MAX_CUSTOM_TEMPLATES = 20;
/** 單一模板最多 30 筆任務 */
export const MAX_CUSTOM_TEMPLATE_TASKS = 30;
/** 模板名稱長度上限 */
export const MAX_CUSTOM_TEMPLATE_NAME = 40;
/** 單一任務標題長度上限 */
export const MAX_CUSTOM_TEMPLATE_TASK_TITLE = 100;
/** 模板描述長度上限 */
export const MAX_CUSTOM_TEMPLATE_DESCRIPTION = 200;
/** 單一模板最多 10 個子任務（每個任務） */
export const MAX_CUSTOM_TEMPLATE_SUBTASKS = 10;

const VALID_PRIORITIES: readonly Priority[] = ["do-now", "schedule", "delegate", "none"];

/** 單一任務草稿正規化：標題必填、priority 合法、offsetDays 為有限整數 */
function normalizeTemplateTask(raw: unknown): CustomTemplateTask | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Partial<CustomTemplateTask>;
  const title =
    typeof obj.title === "string" ? obj.title.trim().slice(0, MAX_CUSTOM_TEMPLATE_TASK_TITLE) : "";
  if (!title) return null;

  const priority: Priority = VALID_PRIORITIES.includes(obj.priority as Priority)
    ? (obj.priority as Priority)
    : "none";

  const offsetDays =
    typeof obj.offsetDays === "number" && Number.isFinite(obj.offsetDays)
      ? Math.max(0, Math.min(365, Math.round(obj.offsetDays)))
      : undefined;

  const description =
    typeof obj.description === "string"
      ? obj.description.trim().slice(0, MAX_CUSTOM_TEMPLATE_DESCRIPTION) || undefined
      : undefined;

  const subTasks = Array.isArray(obj.subTasks)
    ? obj.subTasks
        .filter((s): s is { title: string } => !!s && typeof s.title === "string")
        .map((s) => ({ title: s.title.trim().slice(0, MAX_CUSTOM_TEMPLATE_TASK_TITLE) }))
        .filter((s) => s.title.length > 0)
        .slice(0, MAX_CUSTOM_TEMPLATE_SUBTASKS)
    : undefined;

  return {
    title,
    priority,
    ...(description ? { description } : {}),
    ...(offsetDays !== undefined ? { offsetDays } : {}),
    ...(subTasks && subTasks.length > 0 ? { subTasks } : {}),
  };
}

/**
 * 正規化使用者自訂模板（自助模板工坊）
 *
 * 防呆上限：
 * - 最多 20 套模板
 * - 每套最多 30 筆任務
 * - 每筆任務最多 10 個子任務
 * - 名稱 ≤ 40 字、任務標題 ≤ 100 字、描述 ≤ 200 字
 * - id 為空或重複者丟棄
 */
export function normalizeCustomTemplates(raw: unknown): CustomTemplate[] | undefined {
  if (!Array.isArray(raw)) return undefined;

  const out: CustomTemplate[] = [];
  const seen = new Set<string>();

  for (const item of raw) {
    if (out.length >= MAX_CUSTOM_TEMPLATES) break;
    if (!item || typeof item !== "object") continue;

    const obj = item as Partial<CustomTemplate>;
    const id = typeof obj.id === "string" ? obj.id.trim().slice(0, 64) : "";
    if (!id || seen.has(id)) continue;

    const name =
      typeof obj.name === "string" ? obj.name.trim().slice(0, MAX_CUSTOM_TEMPLATE_NAME) : "";
    if (!name) continue;

    const tasks = Array.isArray(obj.tasks)
      ? obj.tasks
          .map(normalizeTemplateTask)
          .filter((t): t is CustomTemplateTask => t !== null)
          .slice(0, MAX_CUSTOM_TEMPLATE_TASKS)
      : [];
    if (tasks.length === 0) continue;

    // §L0：模板內 tags 最多 1 個
    const tags = Array.isArray(obj.tags)
      ? obj.tags
          .filter((t): t is string => typeof t === "string" && t.trim().length > 0)
          .map((t) => t.trim().slice(0, 20))
          .slice(0, 1)
      : [];

    const icon = typeof obj.icon === "string" ? obj.icon.slice(0, 4) : undefined;
    const color = typeof obj.color === "string" && /^#[0-9a-fA-F]{6}$/.test(obj.color) ? obj.color : undefined;
    const createdAt = typeof obj.createdAt === "string" ? obj.createdAt : undefined;

    seen.add(id);
    out.push({
      id,
      name,
      tasks,
      ...(tags.length > 0 ? { tags } : {}),
      ...(icon ? { icon } : {}),
      ...(color ? { color } : {}),
      ...(createdAt ? { createdAt } : {}),
    });
  }

  return out.length > 0 ? out : undefined;
}

/** 正規化第 4 顆自訂紅線：label 裁切 20 字、time 需為合法 HH:mm、enabled 需為 boolean */
export function normalizeCustomAnchor(raw: unknown): CustomRhythmAnchor | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const obj = raw as Partial<CustomRhythmAnchor>;
  const label = typeof obj.label === "string" ? obj.label.trim().slice(0, 20) : "";
  const time =
    typeof obj.time === "string" && parseHHmm(obj.time) !== null ? obj.time : undefined;
  if (!label || !time) return undefined;
  return { label, time, enabled: obj.enabled === true };
}

/** 正規化方案休眠紀錄：純物件 Record、resumeDate 需為 YYYY-MM-DD */
export function normalizePausedPlans(
  raw: unknown
): Record<string, PausedPlanEntry> | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const out: Record<string, PausedPlanEntry> = {};
  for (const [planId, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!planId || !value || typeof value !== "object") continue;
    const entry = value as Partial<PausedPlanEntry>;
    const pausedAt =
      typeof entry.pausedAt === "string" && entry.pausedAt
        ? entry.pausedAt
        : new Date().toISOString();
    const resumeDate =
      typeof entry.resumeDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(entry.resumeDate)
        ? entry.resumeDate
        : undefined;
    out[planId] = { pausedAt, ...(resumeDate ? { resumeDate } : {}) };
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/**
 * 把外部（localStorage / 雲端 / Agent API）傳入的設定資料正規化。
 *
 * 關鍵對齊：`enabled.custom` 以 `customAnchor.enabled` 為單一事實來源。
 * 雲端可能只有 `customAnchor.enabled = true` 而漏了 `enabled.custom`，
 * 若不對齊，開關會顯示為關閉但紅線實際上仍在觸發。
 */
export function normalizeSettings(raw: unknown): RhythmSettings {
  if (!raw || typeof raw !== "object") return DEFAULT_RHYTHM_SETTINGS;
  const obj = raw as Partial<RhythmSettings>;
  const customAnchor = normalizeCustomAnchor(obj.customAnchor);
  const pausedPlans = normalizePausedPlans(obj.pausedPlans);
  const customTemplates = normalizeCustomTemplates(obj.customTemplates);
  return {
    wakeTime:
      typeof obj.wakeTime === "string" && parseHHmm(obj.wakeTime) !== null
        ? obj.wakeTime
        : DEFAULT_RHYTHM_SETTINGS.wakeTime,
    offDutyTime:
      typeof obj.offDutyTime === "string" && parseHHmm(obj.offDutyTime) !== null
        ? obj.offDutyTime
        : DEFAULT_RHYTHM_SETTINGS.offDutyTime,
    screensOffTime:
      typeof obj.screensOffTime === "string" && parseHHmm(obj.screensOffTime) !== null
        ? obj.screensOffTime
        : DEFAULT_RHYTHM_SETTINGS.screensOffTime,
    enabled: {
      wake: obj.enabled?.wake ?? DEFAULT_RHYTHM_SETTINGS.enabled.wake,
      offduty: obj.enabled?.offduty ?? DEFAULT_RHYTHM_SETTINGS.enabled.offduty,
      screensoff: obj.enabled?.screensoff ?? DEFAULT_RHYTHM_SETTINGS.enabled.screensoff,
      custom: customAnchor ? customAnchor.enabled : (obj.enabled?.custom ?? false),
    },
    mvdEnabled: typeof obj.mvdEnabled === "boolean" ? obj.mvdEnabled : false,
    slotGridEnabled:
      typeof obj.slotGridEnabled === "boolean"
        ? obj.slotGridEnabled
        : DEFAULT_RHYTHM_SETTINGS.slotGridEnabled,
    themeDays: Array.isArray(obj.themeDays) ? obj.themeDays : [],
    ...(customAnchor ? { customAnchor } : {}),
    ...(pausedPlans ? { pausedPlans } : {}),
    ...(customTemplates ? { customTemplates } : {}),
  };
}

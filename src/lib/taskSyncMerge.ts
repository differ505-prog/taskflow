import type { Task } from "./types";

/** 7 天墓碑保留期：防止離線裝置／舊分頁重開時把已刪除任務當成「本地孤兒」重新推回雲端 */
export const TASK_TOMBSTONE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const TOMBSTONES_PREFIX = "taskflow_deleted_tombstones_";
const PENDING_DELETES_PREFIX = "taskflow_pending_task_deletes_";
const PENDING_CREATES_PREFIX = "taskflow_pending_task_creates_";

function readRecord(key: string): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function writeRecord(key: string, data: Record<string, number>): void {
  if (typeof window === "undefined") return;
  try {
    if (Object.keys(data).length === 0) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(data));
    }
  } catch {
    // localStorage 滿載或隱私模式時靜默略過
  }
}

function readIdList(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeIdList(key: string, ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    if (ids.length === 0) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(ids));
    }
  } catch {
    // localStorage 滿載或隱私模式時靜默略過
  }
}

export function recordTaskTombstone(uid: string | undefined, taskId: string, now = Date.now()): void {
  if (!uid) return;
  const key = `${TOMBSTONES_PREFIX}${uid}`;
  const map = readRecord(key);
  const pruned: Record<string, number> = {};
  for (const [id, ts] of Object.entries(map)) {
    if (typeof ts === "number" && now - ts < TASK_TOMBSTONE_TTL_MS) {
      pruned[id] = ts;
    }
  }
  pruned[taskId] = now;
  writeRecord(key, pruned);
}

export function removeTaskTombstone(uid: string | undefined, taskId: string): void {
  if (!uid) return;
  const key = `${TOMBSTONES_PREFIX}${uid}`;
  const map = readRecord(key);
  if (!(taskId in map)) return;
  delete map[taskId];
  writeRecord(key, map);
}

export function getActiveTombstoneIds(uid: string | undefined, now = Date.now()): Set<string> {
  if (!uid) return new Set();
  const key = `${TOMBSTONES_PREFIX}${uid}`;
  const map = readRecord(key);
  const active = new Set<string>();
  const pruned: Record<string, number> = {};
  let changed = false;
  for (const [id, ts] of Object.entries(map)) {
    if (typeof ts === "number" && now - ts < TASK_TOMBSTONE_TTL_MS) {
      active.add(id);
      pruned[id] = ts;
    } else {
      changed = true;
    }
  }
  if (changed) writeRecord(key, pruned);
  return active;
}

export function addPendingTaskDelete(uid: string | undefined, taskId: string): void {
  if (!uid) return;
  const key = `${PENDING_DELETES_PREFIX}${uid}`;
  const ids = readIdList(key);
  if (!ids.includes(taskId)) {
    writeIdList(key, [...ids, taskId]);
  }
}

export function removePendingTaskDelete(uid: string | undefined, taskId: string): void {
  if (!uid) return;
  const key = `${PENDING_DELETES_PREFIX}${uid}`;
  const ids = readIdList(key);
  if (!ids.includes(taskId)) return;
  writeIdList(key, ids.filter((id) => id !== taskId));
}

export function getPendingTaskDeletes(uid: string | undefined): string[] {
  if (!uid) return [];
  return readIdList(`${PENDING_DELETES_PREFIX}${uid}`);
}

export function addPendingTaskCreate(uid: string | undefined, taskId: string): void {
  if (!uid) return;
  const key = `${PENDING_CREATES_PREFIX}${uid}`;
  const ids = readIdList(key);
  if (!ids.includes(taskId)) {
    writeIdList(key, [...ids, taskId]);
  }
}

export function removePendingTaskCreate(uid: string | undefined, taskId: string): void {
  if (!uid) return;
  const key = `${PENDING_CREATES_PREFIX}${uid}`;
  const ids = readIdList(key);
  if (!ids.includes(taskId)) return;
  writeIdList(key, ids.filter((id) => id !== taskId));
}

export function getPendingTaskCreates(uid: string | undefined): Set<string> {
  if (!uid) return new Set();
  return new Set(readIdList(`${PENDING_CREATES_PREFIX}${uid}`));
}

export interface MergeCloudAndLocalTasksInput {
  prevTasks: Task[];
  cloudTasks: Task[];
  deletedIds: Set<string>;
  syncedTaskIds: Set<string>;
  pendingCreateIds: Set<string>;
  sharedListIds: Set<string>;
  isWithinRecentWriteWindow: (id: string) => boolean;
  isWithinEditingActivityWindow: (id: string) => boolean;
  reconciledLocalPush: Map<string, string>;
}

export interface MergeCloudAndLocalTasksResult {
  result: Task[];
  toPushUp: Task[];
  ackPendingCreateIds: string[];
}

/**
 * 合併雲端與本地任務：
 * 1. 嚴格排除 deletedIds（含進行中刪除、pendingDeletes、tombstones）
 * 2. 僅保留「待上雲的新增 (pendingCreateIds)」或「5 秒寫入保護窗內」的本地未上雲任務
 * 3. 已在他端刪除、只殘留於舊裝置 localStorage 的任務不當孤兒回推，直接隨雲端清除
 */
export function mergeCloudAndLocalTasks({
  prevTasks,
  cloudTasks,
  deletedIds,
  syncedTaskIds,
  pendingCreateIds,
  sharedListIds,
  isWithinRecentWriteWindow,
  isWithinEditingActivityWindow,
  reconciledLocalPush,
}: MergeCloudAndLocalTasksInput): MergeCloudAndLocalTasksResult {
  const prevWithoutDeleted = prevTasks.filter((t) => !deletedIds.has(t.id));
  const localById = new Map(prevWithoutDeleted.map((t) => [t.id, t]));
  const cloudWithoutDeleted = cloudTasks.filter((t) => !deletedIds.has(t.id));

  const cloudIds = new Set<string>();
  const newerLocalTasks: Task[] = [];
  const ackPendingCreateIds: string[] = [];

  const merged = cloudWithoutDeleted.map((cloudT) => {
    cloudIds.add(cloudT.id);
    syncedTaskIds.add(cloudT.id);
    if (pendingCreateIds.has(cloudT.id)) {
      ackPendingCreateIds.push(cloudT.id);
    }

    const local = localById.get(cloudT.id);
    if (local) {
      if (isWithinRecentWriteWindow(cloudT.id)) return local;
      if (isWithinEditingActivityWindow(cloudT.id)) return local;
      if (new Date(local.updatedAt).getTime() > new Date(cloudT.updatedAt).getTime()) {
        if (reconciledLocalPush.get(local.id) !== local.updatedAt) {
          newerLocalTasks.push(local);
        }
        return local;
      }
    }
    return cloudT;
  });

  // 僅保留：尚未上雲的個人任務，且必須明確屬於「本地待建立 / 剛寫入保護窗」
  // 舊裝置 localStorage 殘留（已在其他裝置刪除）一律以雲端為準淘汰，禁止當成孤兒重新推回雲端。
  const trueLocalOnly = prevWithoutDeleted.filter((t) => {
    if (cloudIds.has(t.id)) return false;
    if (syncedTaskIds.has(t.id)) return false;
    if (t.listId && sharedListIds.has(t.listId)) return false;
    return pendingCreateIds.has(t.id) || isWithinRecentWriteWindow(t.id);
  });

  const pendingOrphansToPush = trueLocalOnly.filter(
    (t) => pendingCreateIds.has(t.id) && !isWithinRecentWriteWindow(t.id) && reconciledLocalPush.get(t.id) !== t.updatedAt
  );

  return {
    result: [...merged, ...trueLocalOnly],
    toPushUp: [...pendingOrphansToPush, ...newerLocalTasks],
    ackPendingCreateIds,
  };
}

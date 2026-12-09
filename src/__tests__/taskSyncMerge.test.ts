import { describe, it, expect, beforeEach } from "vitest";
import type { Task } from "@/lib/types";
import {
  TASK_TOMBSTONE_TTL_MS,
  addPendingTaskCreate,
  addPendingTaskDelete,
  getActiveTombstoneIds,
  getPendingTaskCreates,
  getPendingTaskDeletes,
  mergeCloudAndLocalTasks,
  recordTaskTombstone,
  removePendingTaskCreate,
  removePendingTaskDelete,
  removeTaskTombstone,
} from "@/lib/taskSyncMerge";

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "t-1",
    title: "拆車邊帳、換鹵素燈",
    status: "todo",
    priority: "delegate",
    tags: [],
    subTasks: [],
    createdAt: "2026-12-03T01:00:00.000Z",
    updatedAt: "2026-12-03T01:00:00.000Z",
    focusMinutes: 0,
    isArchived: false,
    order: 0,
    ...overrides,
  };
}

describe("taskSyncMerge — 防已刪任務復活", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("已刪任務即使仍在雲端回傳（DELETE 尚未送達/失敗重試中），會被 deletedIds 過濾且不回推", () => {
    const deletedTask = makeTask({ id: "t-del" });
    const { result, toPushUp } = mergeCloudAndLocalTasks({
      prevTasks: [],
      cloudTasks: [deletedTask],
      deletedIds: new Set(["t-del"]),
      syncedTaskIds: new Set(),
      pendingCreateIds: new Set(),
      sharedListIds: new Set(),
      isWithinRecentWriteWindow: () => false,
      isWithinEditingActivityWindow: () => false,
      reconciledLocalPush: new Map(),
    });

    expect(result).toHaveLength(0);
    expect(toPushUp).toHaveLength(0);
  });

  it("他端已從雲端刪除的任務，只存在本機舊 localStorage 時會直接淘汰，不會當孤兒推回雲端", () => {
    const staleLocalTask = makeTask({ id: "t-stale" });
    const { result, toPushUp } = mergeCloudAndLocalTasks({
      prevTasks: [staleLocalTask],
      cloudTasks: [],
      deletedIds: new Set(),
      syncedTaskIds: new Set(),
      pendingCreateIds: new Set(),
      sharedListIds: new Set(),
      isWithinRecentWriteWindow: () => false,
      isWithinEditingActivityWindow: () => false,
      reconciledLocalPush: new Map(),
    });

    expect(result).toHaveLength(0);
    expect(toPushUp).toHaveLength(0);
  });

  it("真正離線新建（在 pendingCreateIds 中）且尚未上雲的任務會保留並進入 toPushUp", () => {
    const offlineNew = makeTask({ id: "t-offline" });
    const { result, toPushUp } = mergeCloudAndLocalTasks({
      prevTasks: [offlineNew],
      cloudTasks: [],
      deletedIds: new Set(),
      syncedTaskIds: new Set(),
      pendingCreateIds: new Set(["t-offline"]),
      sharedListIds: new Set(),
      isWithinRecentWriteWindow: () => false,
      isWithinEditingActivityWindow: () => false,
      reconciledLocalPush: new Map(),
    });

    expect(result.map((t) => t.id)).toEqual(["t-offline"]);
    expect(toPushUp.map((t) => t.id)).toEqual(["t-offline"]);
  });

  it("墓碑與待刪/待建佇列支援寫入、TTL 過期清除與撤銷移除", () => {
    const uid = "user-1";
    const now = 1_700_000_000_000;
    recordTaskTombstone(uid, "t-expired", now - TASK_TOMBSTONE_TTL_MS - 1000);
    recordTaskTombstone(uid, "t-fresh", now);

    const active = getActiveTombstoneIds(uid, now);
    expect(active.has("t-fresh")).toBe(true);
    expect(active.has("t-expired")).toBe(false);

    removeTaskTombstone(uid, "t-fresh");
    expect(getActiveTombstoneIds(uid, now).has("t-fresh")).toBe(false);

    addPendingTaskDelete(uid, "t-2");
    expect(getPendingTaskDeletes(uid)).toEqual(["t-2"]);
    removePendingTaskDelete(uid, "t-2");
    expect(getPendingTaskDeletes(uid)).toEqual([]);

    addPendingTaskCreate(uid, "t-3");
    expect(getPendingTaskCreates(uid).has("t-3")).toBe(true);
    removePendingTaskCreate(uid, "t-3");
    expect(getPendingTaskCreates(uid).has("t-3")).toBe(false);
  });
});

/**
 * sharedListBridge — 共享清單（Shared List）Supabase 轉發層
 *
 * 歷史沿革：本檔內容原位於 `src/lib/firestore.ts`（Firestore 雙軌架構的轉發層）。
 * 自 2026-07 起 Shared List 全數改用 Supabase Realtime + Postgres，
 * 為讓「徹底退場 Firebase 雙軌架構」得以刪除整個 firestore.ts，
 * 將其中純 Supabase 的共享清單函式獨立至此。
 *
 * ⚠️ 本檔 **完全不得** import `firebase/*`。
 *    依賴方向：sharedListBridge → sharedSync → supabase
 */
import type { Task, TaskList, SharedListMeta, SharedListSnapshot } from "./types";
import * as SharedSync from "./sharedSync";
import { isSupabaseConfigured } from "./supabase";
import { logger } from "./logger";

const log = logger.ns("sharedListBridge");

/** 取消訂閱函式（與 firebase/firestore 的 Unsubscribe 結構相容，但不依賴 firebase） */
export type Unsubscribe = () => void;

function normalizeSnapshot(
  snap: NonNullable<Awaited<ReturnType<typeof SharedSync.fetchSharedSnapshot>>>
): SharedListSnapshot {
  return {
    list: { ...snap.list, sharedId: snap.list.id, ownerId: snap.list.ownerId ?? "" },
    tasks: snap.tasks,
    ownerId: snap.list.ownerId ?? "",
    ownerName: snap.ownerName,
    updatedAt: new Date().toISOString(),
  };
}

export async function createSharedList(
  list: TaskList,
  tasks: Task[],
  ownerId: string,
  ownerName?: string,
  ownerEmail?: string | null
): Promise<string> {
  const sharedListId = `sl_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

  await SharedSync.ensureSharedList({
    sharedListId,
    ownerUid: ownerId,
    ownerEmail: ownerEmail ?? null,
    ownerName: ownerName || "",
    list: { ...list, sharedId: sharedListId, ownerId },
  });

  // 一次寫入第一批任務（每個都會拿到獨立 row + position）
  if (tasks.length > 0) {
    await SharedSync.upsertSharedTasks(sharedListId, tasks);
  }

  return sharedListId;
}

export async function updateSharedSnapshot(
  sharedListId: string,
  list: TaskList,
  tasks: Task[],
  _ownerId: string,
  _ownerName?: string,
  onWriteComplete?: (sharedListId: string, tasks: Task[]) => void
): Promise<void> {
  // 1) 更新 list 自身 (僅更新會變動的欄位，避免無謂觸發)
  const { data: listRow } = await (await import("./supabase")).supabase!
    .from("shared_lists")
    .select("name,icon,color")
    .eq("id", sharedListId)
    .maybeSingle();

  if (
    !listRow ||
    listRow.name !== list.name ||
    (listRow.icon || "📋") !== (list.icon || "📋") ||
    (listRow.color || "#3B82F6") !== (list.color || "#3B82F6")
  ) {
    await SharedSync.ensureSharedList({
      sharedListId,
      ownerUid: list.ownerId || _ownerId,
      ownerEmail: null,
      ownerName: _ownerName || "",
      list,
    });
  }

  // 2) 用 Server-side diff：先抓 server rows，比對 id -> 在, 不在 -> 刪除
  const { data: existingRows } = await (await import("./supabase")).supabase!
    .from("shared_tasks")
    .select("id")
    .eq("shared_list_id", sharedListId);

  const existingIds = new Set((existingRows || []).map((r: any) => r.id));
  const incomingIds = new Set(tasks.map((t) => t.id));

  const toUpsert = tasks.filter((t) => t.id && !existingIds.has(t.id) || existingIds.has(t.id));
  const toDelete = Array.from(existingIds).filter((id) => !incomingIds.has(id));

  if (toUpsert.length > 0) {
    await SharedSync.upsertSharedTasks(sharedListId, toUpsert);
  }
  await Promise.all(
    toDelete.map((id) => SharedSync.deleteSharedTask(sharedListId, id))
  );

  if (onWriteComplete) {
    try {
      onWriteComplete(sharedListId, tasks);
    } catch (cbError) {
      log.error("onWriteComplete threw", { error: cbError });
    }
  }
}

export async function getSharedSnapshot(sharedListId: string): Promise<SharedListSnapshot | null> {
  const snap = await SharedSync.fetchSharedSnapshot(sharedListId);
  if (!snap) return null;
  return normalizeSnapshot(snap);
}

export async function subscribeToSharedSnapshot(
  sharedListId: string,
  onUpdate: (snapshot: SharedListSnapshot | null) => void,
  onDeleted?: () => void
): Promise<Unsubscribe> {
  if (!isSupabaseConfigured()) {
    log.warn("Supabase not configured; realtime disabled");
    onUpdate(null);
    return Promise.resolve(() => {});
  }

  const unsub = SharedSync.subscribeToSharedList(sharedListId, (snap) => {
    if (!snap) {
      onDeleted?.();
      onUpdate(null);
      return;
    }
    onUpdate(normalizeSnapshot(snap));
  });

  return Promise.resolve(() => unsub());
}

export async function deleteSharedList(sharedListId: string): Promise<void> {
  // v3 改用 SECURITY DEFINER RPC（migration 0020）繞過 sl_write RLS；
  // cascade 仍由 FK 自動清掉 tasks / members。
  const { supabase } = await import("./supabase");
  if (supabase) {
    const { error } = await supabase.rpc("delete_shared_list_v2", {
      p_sid: sharedListId,
    });
    if (error) throw error;
  }
}

export async function getSharedListMeta(sharedListId: string): Promise<SharedListMeta | null> {
  const snap = await SharedSync.fetchSharedSnapshot(sharedListId);
  if (!snap) return null;
  return {
    id: sharedListId,
    ownerId: snap.list.ownerId ?? "",
    listId: snap.list.id,
    ownerName: snap.ownerName,
    createdAt: snap.list.createdAt ?? new Date().toISOString(),
  };
}

// 成員管理 API（轉接給 SharedSync）
export async function inviteToSharedList(
  sharedListId: string,
  memberEmail: string,
  role: "editor" | "viewer" = "editor"
): Promise<void> {
  await SharedSync.inviteMember({ sharedListId, memberEmail, role });
}

export async function kickFromSharedList(
  sharedListId: string,
  memberEmail: string
): Promise<void> {
  await SharedSync.removeMember({ sharedListId, memberEmail });
}

export async function bindCurrentUserToSharedList(args: {
  sharedListId: string;
  memberUid: string;
  memberEmail: string;
}): Promise<void> {
  // 走 RPC：後端比對 email 後才寫入 — 補釘 #3
  await SharedSync.acceptInvite({
    sharedListId: args.sharedListId,
    callerUid: args.memberUid,
    callerEmail: args.memberEmail,
  });
}

export async function getMyRoleInSharedList(
  sharedListId: string,
  callerUid: string
): Promise<"owner" | "editor" | "viewer" | null> {
  return SharedSync.getMyRole({ sharedListId, callerUid });
}

export async function listSharedMembers(sharedListId: string) {
  return SharedSync.listMembers(sharedListId);
}

export async function setSharedTaskPosition(
  sharedListId: string,
  taskId: string,
  position: number
): Promise<void> {
  await SharedSync.setSharedTaskPosition(sharedListId, taskId, position);
}

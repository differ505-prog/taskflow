/**
 * betaListFS.ts — Beta 測試者名單存儲層
 *
 * 策略（單一來源）：
 * - Supabase (primary)：寫入 beta_users 表，所有已登入者即時讀取
 *
 * 2026-11 退場 Firebase 雙軌：
 * Firestore `permissions/betas/emails` legacy 分支已移除，
 * role 判定完全脫離 Firebase，僅以 Supabase `beta_users` 表為準。
 */
import { supabase, isSupabaseConfigured } from "./supabase";

/** 取消訂閱函式（維持既有 exported function 簽名相容） */
export type Unsubscribe = () => void;

// ─── Supabase helpers ─────────────────────────────────────────────────
async function getSupabaseBetaEmails(): Promise<string[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const { data, error } = await supabase!
      .from("beta_users")
      .select("email")
      .order("added_at", { ascending: true });
    if (error || !data) return [];
    return (data as { email: string }[]).map((r) => r.email);
  } catch {
    return [];
  }
}

// ─── Supabase subscribe ───────────────────────────────────────────────
/**
 * 即時訂閱 Beta 名單
 * @returns unsubscribe function
 */
export function subscribeBetaUsers(
  callback: (emails: string[]) => void
): Unsubscribe {
  if (!isSupabaseConfigured()) {
    callback([]);
    return () => {};
  }

  const channel = supabase!
    .channel("beta_users_realtime")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "beta_users" },
      () => {
        void getSupabaseBetaEmails().then((emails) => callback(emails));
      }
    )
    .subscribe();

  // 初次載入
  void getSupabaseBetaEmails().then((emails) => callback(emails));

  return () => {
    supabase!.removeChannel(channel);
  };
}

/**
 * 新增 Beta 用戶（Admin 操作）— 寫入 beta_users 表
 */
export async function addBetaUserFS(
  email: string,
  addedByUid: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase 未配置，無法新增 Beta 用戶");
  }
  const { error } = await supabase!.rpc("add_beta_user", { p_email: email });
  if (error) throw error;
}

/**
 * 移除 Beta 用戶（Admin 操作）— 從 beta_users 表刪除
 */
export async function removeBetaUserFS(email: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase 未配置，無法移除 Beta 用戶");
  }
  const { error } = await supabase!.rpc("remove_beta_user", { p_email: email });
  if (error) throw error;
}

/**
 * 一次讀取所有 Beta 名單（一次性，給非即時場景用）
 */
export async function getBetaUsersFS(): Promise<string[]> {
  const sb = await getSupabaseBetaEmails();
  return Array.from(new Set(sb));
}

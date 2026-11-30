/**
 * taskCommentsFS.ts — 任務評論存儲層
 *
 * 策略（單一來源）：
 * - Supabase：新建評論寫入 task_comments 表，多用戶共享，即時訂閱
 *
 * 2026-11 退場 Firebase 雙軌：
 * Firestore `users/{uid}/tasks/{taskId}/comments` legacy 分支已移除，
 * UI 層只對外暴露 subscribeTaskComments，不需感知底層差異。
 */
import { supabase, isSupabaseConfigured } from "./supabase";

// ─── Types ────────────────────────────────────────────────────────────
export interface TaskComment {
  id: string;
  content: string;
  authorUid: string;
  authorEmail: string;
  createdAt: string; // ISO
}

// ─── Supabase helpers ────────────────────────────────────────────────
function generateCommentId(): string {
  return `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

async function upsertSupabaseComment(args: {
  uid: string;
  taskId: string;
  authorEmail: string;
  content: string;
}): Promise<TaskComment> {
  const id = generateCommentId();
  const comment: TaskComment = {
    id,
    content: args.content.trim(),
    authorUid: args.uid,
    authorEmail: args.authorEmail,
    createdAt: new Date().toISOString(),
  };

  const { error } = await supabase!.from("task_comments").insert({
    id,
    task_id: args.taskId,
    content: comment.content,
    author_uid: args.uid,
    author_email: args.authorEmail,
    created_at: comment.createdAt,
  });
  if (error) throw error;

  return comment;
}

async function deleteSupabaseComment(args: {
  uid: string;
  commentId: string;
}): Promise<void> {
  const { error } = await supabase!
    .from("task_comments")
    .delete()
    .eq("id", args.commentId)
    .eq("author_uid", args.uid);
  if (error) throw error;
}

// ─── Exported API ────────────────────────────────────────────────────

/**
 * 訂閱任務的所有評論（即時訂閱 task_comments 表）
 */
export async function subscribeTaskComments(
  uid: string,
  taskId: string,
  onUpdate: (comments: TaskComment[]) => void
): Promise<() => void> {
  if (!isSupabaseConfigured()) {
    onUpdate([]);
    return () => {};
  }

  let sbComments: TaskComment[] = [];

  function setSbComments(fn: (prev: TaskComment[]) => TaskComment[]) {
    sbComments = fn(sbComments);
    onUpdate([...sbComments].sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
  }

  // Supabase Realtime 訂閱
  const channel = supabase!
    .channel(`task_comments:${taskId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "task_comments",
        filter: `task_id=eq.${taskId}`,
      },
      (payload) => {
        if (payload.eventType === "INSERT") {
          const row = payload.new as Record<string, unknown>;
          const comment: TaskComment = {
            id: row.id as string,
            content: row.content as string,
            authorUid: row.author_uid as string,
            authorEmail: row.author_email as string,
            createdAt: row.created_at as string,
          };
          setSbComments((prev) => {
            if (prev.find((c) => c.id === comment.id)) return prev;
            return [...prev, comment];
          });
        } else if (payload.eventType === "DELETE") {
          const row = payload.old as Record<string, unknown>;
          setSbComments((prev) => prev.filter((c) => c.id !== row.id));
        }
      }
    )
    .subscribe();

  // 初次載入
  try {
    const { data, error } = await supabase!
      .from("task_comments")
      .select("*")
      .eq("task_id", taskId)
      .order("created_at", { ascending: true });

    if (!error && data) {
      sbComments = (data as Record<string, unknown>[]).map((row) => ({
        id: row.id as string,
        content: row.content as string,
        authorUid: row.author_uid as string,
        authorEmail: row.author_email as string,
        createdAt: row.created_at as string,
      }));
      onUpdate([...sbComments].sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
    }
  } catch (err) {
    console.warn("[TaskComments][Supabase] initial fetch failed:", err);
  }

  return () => {
    supabase!.removeChannel(channel);
  };
}

/**
 * 新增評論 — 寫入 task_comments 表
 */
export async function addTaskComment(args: {
  uid: string;
  taskId: string;
  authorEmail: string;
  content: string;
}): Promise<TaskComment> {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase 未配置，無法新增評論");
  }
  return upsertSupabaseComment(args);
}

/**
 * 刪除評論（僅作者本人）— 從 task_comments 表刪除
 */
export async function deleteTaskComment(args: {
  uid: string;
  taskId: string;
  commentId: string;
}): Promise<void> {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase 未配置，無法刪除評論");
  }
  return deleteSupabaseComment({ uid: args.uid, commentId: args.commentId });
}

/**
 * 一次性讀取所有評論（給匯出功能用）
 */
export async function getAllTaskComments(
  uid: string,
  taskId: string
): Promise<TaskComment[]> {
  const sb: TaskComment[] = [];
  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabase!
        .from("task_comments")
        .select("*")
        .eq("task_id", taskId)
        .order("created_at", { ascending: true });
      if (!error && data) {
        (data as Record<string, unknown>[]).forEach((row) => {
          sb.push({
            id: row.id as string,
            content: row.content as string,
            authorUid: row.author_uid as string,
            authorEmail: row.author_email as string,
            createdAt: row.created_at as string,
          });
        });
      }
    } catch {
      // ignore
    }
  }

  return [...sb].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

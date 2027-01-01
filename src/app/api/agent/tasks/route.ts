/**
 * /api/agent/tasks — 給 AI Agent（如 Meta Muse）使用的任務 CRUD API
 *
 * 驗證：
 *   - `Authorization: Bearer <AGENT_API_KEY>`（金鑰存環境變數 `AGENT_API_KEY`，無預設值）
 *
 * 目標使用者 UID 解析順序：
 *   1. `x-user-uid` header 或 `?uid=` query param
 *   2. 環境變數 `AGENT_TARGET_UID`
 *   3. Email 查詢：`?email=` 或 `AGENT_TARGET_EMAIL` 或 `NEXT_PUBLIC_ADMIN_EMAILS` 首筆
 *
 * 資料層（§23）：
 *   - 個人任務統一讀寫 Supabase `public.personal_tasks`
 */
import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { verifyAgentBearerAuth } from "@/lib/agentAuth";
import type { Priority, SubTask, Task, TaskStatus } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TABLE = "personal_tasks";
const MAX_TASK_BYTES = 16384;

const PrioritySchema = z.enum(["do-now", "schedule", "delegate", "none"]);
const TaskStatusSchema = z.enum(["todo", "in-progress", "done"]);
const IsoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");
const TimeSchema = z.string().regex(/^\d{2}:\d{2}$/, "Expected HH:mm");

const SubTaskSchema = z.object({
  id: z.string().min(1).max(128),
  title: z.string().trim().min(1).max(500),
  status: z.enum(["todo", "done"]),
  createdAt: z.string().min(1),
  order: z.number().finite(),
});

const RecurrenceSchema = z.object({
  pattern: z.enum(["daily", "weekly", "monthly", "yearly", "custom"]),
  interval: z.number().int().min(1).max(365),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).max(7).optional(),
  dayOfMonth: z.number().int().min(1).max(31).optional(),
  weekOfMonth: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(-1)]).optional(),
  weekday: z.number().int().min(0).max(6).optional(),
  endDate: z.string().optional(),
  completedCount: z.number().int().min(0).default(0),
});

const OutputTargetSchema = z.object({
  count: z.number().positive(),
  unit: z.string().trim().min(1).max(40),
});

const TaskFieldsSchema = {
  title: z.string().trim().min(1).max(500),
  description: z.string().max(10000).optional(),
  priority: PrioritySchema.optional(),
  status: TaskStatusSchema.optional(),
  startDate: IsoDateSchema.nullable().optional(),
  dueDate: IsoDateSchema.nullable().optional(),
  dueTime: TimeSchema.nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(50)).max(20).optional(),
  listId: z.string().min(1).max(128).nullable().optional(),
  parentId: z.string().min(1).max(128).nullable().optional(),
  subTasks: z.array(SubTaskSchema).max(50).optional(),
  recurrence: RecurrenceSchema.nullable().optional(),
  reminder: z.string().nullable().optional(),
  isArchived: z.boolean().optional(),
  isPinned: z.boolean().optional(),
  completedAt: z.string().nullable().optional(),
  durationMinutes: z.number().int().min(1).max(1440).nullable().optional(),
  pomodoroMinutes: z.number().int().min(1).max(180).nullable().optional(),
  outputTarget: OutputTargetSchema.nullable().optional(),
  outputCount: z.number().min(0).optional(),
  order: z.number().finite().optional(),
};

const CreateTaskSchema = z.object({
  id: z.string().trim().min(1).max(128).optional(),
  ...TaskFieldsSchema,
});

const UpdateTaskSchema = z
  .object({
    id: z.string().trim().min(1).max(128).optional(),
    ...TaskFieldsSchema,
    title: TaskFieldsSchema.title.optional(),
  })
  .strict();

function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function resolveTargetUid(
  req: NextRequest,
  admin: SupabaseClient
): Promise<{ uid: string } | { error: string; status: number }> {
  const explicitUid =
    req.headers.get("x-user-uid")?.trim() ||
    req.nextUrl.searchParams.get("uid")?.trim();
  if (explicitUid) return { uid: explicitUid };

  const envUid = process.env.AGENT_TARGET_UID?.trim();
  if (envUid) return { uid: envUid };

  const targetEmail =
    req.nextUrl.searchParams.get("email")?.trim() ||
    process.env.AGENT_TARGET_EMAIL?.trim() ||
    process.env.NEXT_PUBLIC_ADMIN_EMAILS?.split(",")[0]?.trim();

  if (!targetEmail) {
    return {
      error:
        "Missing target user: set AGENT_TARGET_UID or AGENT_TARGET_EMAIL, or pass x-user-uid header",
      status: 400,
    };
  }

  const { data, error } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });
  if (error) {
    return { error: `Failed to resolve user: ${error.message}`, status: 500 };
  }

  const matched = data.users.find(
    (u) => u.email?.toLowerCase() === targetEmail.toLowerCase()
  );
  if (!matched?.id) {
    return { error: "Target user not found for configured email", status: 404 };
  }
  return { uid: matched.id };
}

async function prepareAuthorizedContext(
  req: NextRequest
): Promise<
  | { ok: true; admin: SupabaseClient; targetUid: string }
  | { ok: false; response: NextResponse }
> {
  const auth = verifyAgentBearerAuth(req.headers.get("authorization"));
  if (!auth.ok) return { ok: false, response: auth.response };

  const admin = getSupabaseAdmin();
  if (!admin) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Supabase admin client is not configured" },
        { status: 500 }
      ),
    };
  }

  const resolved = await resolveTargetUid(req, admin);
  if ("error" in resolved) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: resolved.error },
        { status: resolved.status }
      ),
    };
  }

  return { ok: true, admin, targetUid: resolved.uid };
}

function isWithinByteLimit(task: Task): boolean {
  return Buffer.byteLength(JSON.stringify(task), "utf8") <= MAX_TASK_BYTES;
}

function toOptionalString(val: string | null | undefined): string | undefined {
  return val === null ? undefined : val;
}

function applyTaskPatch(
  existing: Task,
  patch: z.infer<typeof UpdateTaskSchema>,
  nowIso: string
): Task {
  const nextStatus: TaskStatus = patch.status ?? existing.status;
  let nextCompletedAt = existing.completedAt;
  if (patch.completedAt !== undefined) {
    nextCompletedAt = toOptionalString(patch.completedAt);
  } else if (patch.status === "done" && existing.status !== "done") {
    nextCompletedAt = nowIso;
  } else if (patch.status && patch.status !== "done" && existing.status === "done") {
    nextCompletedAt = undefined;
  }

  const nextPriority: Priority = patch.priority ?? existing.priority;
  const nextSubTasks: SubTask[] | undefined = patch.subTasks ?? existing.subTasks;

  return {
    ...existing,
    title: patch.title ?? existing.title,
    description: patch.description ?? existing.description,
    priority: nextPriority,
    status: nextStatus,
    startDate: patch.startDate !== undefined ? toOptionalString(patch.startDate) : existing.startDate,
    dueDate: patch.dueDate !== undefined ? toOptionalString(patch.dueDate) : existing.dueDate,
    dueTime: patch.dueTime !== undefined ? toOptionalString(patch.dueTime) : existing.dueTime,
    tags: patch.tags ?? existing.tags,
    listId: patch.listId !== undefined ? toOptionalString(patch.listId) : existing.listId,
    parentId: patch.parentId !== undefined ? toOptionalString(patch.parentId) : existing.parentId,
    subTasks: nextSubTasks,
    recurrence: patch.recurrence !== undefined ? (patch.recurrence ?? undefined) : existing.recurrence,
    reminder: patch.reminder !== undefined ? toOptionalString(patch.reminder) : existing.reminder,
    isArchived: patch.isArchived ?? existing.isArchived,
    isPinned: patch.isPinned ?? existing.isPinned,
    completedAt: nextCompletedAt,
    durationMinutes:
      patch.durationMinutes !== undefined
        ? (patch.durationMinutes ?? undefined)
        : existing.durationMinutes,
    pomodoroMinutes:
      patch.pomodoroMinutes !== undefined
        ? (patch.pomodoroMinutes ?? undefined)
        : existing.pomodoroMinutes,
    outputTarget:
      patch.outputTarget !== undefined
        ? (patch.outputTarget ?? undefined)
        : existing.outputTarget,
    outputCount: patch.outputCount ?? existing.outputCount,
    order: patch.order ?? existing.order,
    id: existing.id,
    createdAt: existing.createdAt,
    ownerUid: existing.ownerUid,
    updatedAt: nowIso,
  };
}

function filterTasks(tasks: Task[], searchParams: URLSearchParams): Task[] {
  const status = searchParams.get("status");
  const priority = searchParams.get("priority");
  const listId = searchParams.get("listId");
  const tag = searchParams.get("tag");
  const search = searchParams.get("search")?.trim().toLowerCase();
  const includeArchived = searchParams.get("includeArchived") === "true";

  return tasks
    .filter((t) => {
      if (!includeArchived && t.isArchived) return false;
      if (status && t.status !== status) return false;
      if (priority && t.priority !== priority) return false;
      if (listId && t.listId !== listId) return false;
      if (tag && !t.tags?.includes(tag)) return false;
      if (search) {
        const hay = `${t.title} ${t.description ?? ""}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const orderDiff = (a.order ?? 0) - (b.order ?? 0);
      if (orderDiff !== 0) return orderDiff;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
}

async function parseJsonBody(
  req: NextRequest
): Promise<{ ok: true; body: unknown } | { ok: false; response: NextResponse }> {
  try {
    return { ok: true, body: await req.json() };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid JSON body" }, { status: 400 }),
    };
  }
}

// ── GET: 列出任務或讀取單筆 (?id=) ────────────────────────────────────
export async function GET(req: NextRequest) {
  const ctx = await prepareAuthorizedContext(req);
  if (!ctx.ok) return ctx.response;

  const taskId = req.nextUrl.searchParams.get("id")?.trim();
  if (taskId) {
    const { data, error } = await ctx.admin
      .from(TABLE)
      .select("data")
      .eq("id", taskId)
      .eq("owner_uid", ctx.targetUid)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, task: data.data as Task });
  }

  const { data, error } = await ctx.admin
    .from(TABLE)
    .select("data")
    .eq("owner_uid", ctx.targetUid);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const allTasks = (data ?? []).map((row) => row.data as Task);
  const tasks = filterTasks(allTasks, req.nextUrl.searchParams);
  return NextResponse.json({ ok: true, count: tasks.length, tasks });
}

// ── POST: 新增任務 ───────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  const ctx = await prepareAuthorizedContext(req);
  if (!ctx.ok) return ctx.response;

  const parsedJson = await parseJsonBody(req);
  if (!parsedJson.ok) return parsedJson.response;

  const parsed = CreateTaskSchema.safeParse(parsedJson.body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const nowIso = new Date().toISOString();
  const status: TaskStatus = input.status ?? "todo";
  const newTask: Task = {
    id: input.id ?? `task-${crypto.randomUUID()}`,
    title: input.title,
    description: input.description,
    priority: input.priority ?? "none",
    status,
    startDate: toOptionalString(input.startDate),
    dueDate: toOptionalString(input.dueDate),
    dueTime: toOptionalString(input.dueTime),
    tags: input.tags ?? [],
    listId: toOptionalString(input.listId),
    parentId: toOptionalString(input.parentId),
    subTasks: input.subTasks,
    recurrence: input.recurrence ?? undefined,
    reminder: toOptionalString(input.reminder),
    isArchived: input.isArchived ?? false,
    isPinned: input.isPinned,
    completedAt:
      input.completedAt !== undefined
        ? toOptionalString(input.completedAt)
        : status === "done"
          ? nowIso
          : undefined,
    durationMinutes: input.durationMinutes ?? undefined,
    pomodoroMinutes: input.pomodoroMinutes ?? undefined,
    outputTarget: input.outputTarget ?? undefined,
    outputCount: input.outputCount ?? 0,
    focusMinutes: 0,
    order: input.order ?? 0,
    ownerUid: ctx.targetUid,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  if (!isWithinByteLimit(newTask)) {
    return NextResponse.json(
      { error: `Task payload exceeds ${MAX_TASK_BYTES} bytes` },
      { status: 413 }
    );
  }

  const { error } = await ctx.admin.from(TABLE).insert({
    id: newTask.id,
    owner_uid: ctx.targetUid,
    data: newTask,
    is_archived: newTask.isArchived,
    created_at: nowIso,
    updated_at: nowIso,
  });

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "Task ID already exists" }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, task: newTask }, { status: 201 });
}

// ── PATCH: 編輯任務 ──────────────────────────────────────────────────
export async function PATCH(req: NextRequest) {
  const ctx = await prepareAuthorizedContext(req);
  if (!ctx.ok) return ctx.response;

  const parsedJson = await parseJsonBody(req);
  if (!parsedJson.ok) return parsedJson.response;

  const parsed = UpdateTaskSchema.safeParse(parsedJson.body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const patch = parsed.data;
  const taskId = patch.id ?? req.nextUrl.searchParams.get("id")?.trim();
  if (!taskId) {
    return NextResponse.json({ error: "Missing task id" }, { status: 400 });
  }

  const updateKeys = Object.keys(patch).filter((k) => k !== "id");
  if (updateKeys.length === 0) {
    return NextResponse.json({ error: "No update fields provided" }, { status: 400 });
  }

  const { data: existingRow, error: fetchError } = await ctx.admin
    .from(TABLE)
    .select("data")
    .eq("id", taskId)
    .eq("owner_uid", ctx.targetUid)
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json({ error: fetchError.message }, { status: 500 });
  }
  if (!existingRow) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  const nowIso = new Date().toISOString();
  const updatedTask = applyTaskPatch(existingRow.data as Task, patch, nowIso);

  if (!isWithinByteLimit(updatedTask)) {
    return NextResponse.json(
      { error: `Task payload exceeds ${MAX_TASK_BYTES} bytes` },
      { status: 413 }
    );
  }

  const { error: updateError } = await ctx.admin
    .from(TABLE)
    .update({
      data: updatedTask,
      is_archived: updatedTask.isArchived,
      updated_at: nowIso,
    })
    .eq("id", taskId)
    .eq("owner_uid", ctx.targetUid);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, task: updatedTask });
}

// ── DELETE: 刪除任務 ─────────────────────────────────────────────────
export async function DELETE(req: NextRequest) {
  const ctx = await prepareAuthorizedContext(req);
  if (!ctx.ok) return ctx.response;

  let taskId = req.nextUrl.searchParams.get("id")?.trim();
  if (!taskId) {
    const rawBody = await req.json().catch(() => null);
    const parsedBody = z.object({ id: z.string().trim().min(1).max(128) }).safeParse(rawBody);
    if (parsedBody.success) {
      taskId = parsedBody.data.id;
    }
  }

  if (!taskId) {
    return NextResponse.json({ error: "Missing task id" }, { status: 400 });
  }

  const { data, error } = await ctx.admin
    .from(TABLE)
    .delete()
    .eq("id", taskId)
    .eq("owner_uid", ctx.targetUid)
    .select("id");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data || data.length === 0) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, deletedId: taskId });
}

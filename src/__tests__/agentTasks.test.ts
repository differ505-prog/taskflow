import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Task } from "@/lib/types";

interface StoredRow {
  id: string;
  owner_uid: string;
  data: Task;
  is_archived: boolean;
  created_at?: string;
  updated_at?: string;
}

const mockStore = new Map<string, StoredRow>();
const mockUsers: Array<{ id: string; email?: string }> = [];

function createMockQuery(table: string) {
  let filterId: string | undefined;
  let filterOwner: string | undefined;
  let mode: "select" | "insert" | "update" | "delete" = "select";
  let payload: Partial<StoredRow> | undefined;

  const execSelect = () => {
    if (table !== "personal_tasks") return { data: [], error: { message: "Unexpected table" } };
    const rows = Array.from(mockStore.values()).filter((r) => {
      if (filterId && r.id !== filterId) return false;
      if (filterOwner && r.owner_uid !== filterOwner) return false;
      return true;
    });
    return { data: rows, error: null };
  };

  const query = {
    select() {
      if (mode === "delete") {
        if (!filterId || !filterOwner) return Promise.resolve({ data: [], error: null });
        const existing = mockStore.get(filterId);
        if (!existing || existing.owner_uid !== filterOwner) {
          return Promise.resolve({ data: [], error: null });
        }
        mockStore.delete(filterId);
        return Promise.resolve({ data: [{ id: filterId }], error: null });
      }
      return query;
    },
    insert(row: StoredRow) {
      mode = "insert";
      if (mockStore.has(row.id)) {
        return Promise.resolve({ data: null, error: { code: "23505", message: "duplicate key" } });
      }
      mockStore.set(row.id, row);
      return Promise.resolve({ data: row, error: null });
    },
    update(values: Partial<StoredRow>) {
      mode = "update";
      payload = values;
      return query;
    },
    delete() {
      mode = "delete";
      return query;
    },
    eq(column: string, value: string) {
      if (column === "id") filterId = value;
      if (column === "owner_uid") filterOwner = value;
      if (mode === "update" && filterId && filterOwner) {
        const existing = mockStore.get(filterId);
        if (existing && existing.owner_uid === filterOwner && payload) {
          mockStore.set(filterId, { ...existing, ...payload });
        }
        return Promise.resolve({ data: null, error: null });
      }
      return query;
    },
    maybeSingle() {
      const res = execSelect();
      return Promise.resolve({ data: res.data[0] ?? null, error: res.error });
    },
    then(resolve: (value: unknown) => unknown) {
      return Promise.resolve(execSelect()).then(resolve);
    },
  };

  return query;
}

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: (table: string) => createMockQuery(table),
    auth: {
      admin: {
        listUsers: async () => ({ data: { users: mockUsers }, error: null }),
      },
    },
  }),
}));

import { DELETE, GET, PATCH, POST } from "@/app/api/agent/tasks/route";

const TEST_ENV_KEY_VALUE = ["unit", "test", "agent", "bearer", "fixture"].join("-");
const TEST_UID = "user-test-uid-001";

function makeReq(
  url: string,
  options: { method?: string; auth?: string; headers?: Record<string, string>; body?: unknown } = {}
): NextRequest {
  const headers = new Headers(options.headers);
  if (options.auth !== undefined) {
    headers.set("Authorization", options.auth);
  }
  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  return new NextRequest(url, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
}

function seedTask(overrides: Partial<Task> = {}): Task {
  const task: Task = {
    id: overrides.id ?? "task-1",
    title: overrides.title ?? "寫 API 測試",
    description: overrides.description ?? "驗證 CRUD 流程",
    priority: overrides.priority ?? "schedule",
    status: overrides.status ?? "todo",
    tags: overrides.tags ?? ["backend"],
    isArchived: overrides.isArchived ?? false,
    focusMinutes: 0,
    order: overrides.order ?? 1,
    ownerUid: overrides.ownerUid ?? TEST_UID,
    createdAt: overrides.createdAt ?? "2027-01-01T00:00:00.000Z",
    updatedAt: overrides.updatedAt ?? "2027-01-01T00:00:00.000Z",
  };
  mockStore.set(task.id, {
    id: task.id,
    owner_uid: task.ownerUid ?? TEST_UID,
    data: task,
    is_archived: task.isArchived,
  });
  return task;
}

describe("/api/agent/tasks", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    mockStore.clear();
    mockUsers.length = 0;
    process.env.AGENT_API_KEY = TEST_ENV_KEY_VALUE;
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "unit-test-service-role-fixture";
    process.env.AGENT_TARGET_UID = TEST_UID;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  describe("Bearer auth", () => {
    it("returns 500 when AGENT_API_KEY is not configured", async () => {
      delete process.env.AGENT_API_KEY;
      const res = await GET(makeReq("http://localhost/api/agent/tasks", { auth: `Bearer ${TEST_ENV_KEY_VALUE}` }));
      expect(res.status).toBe(500);
    });

    it("returns 401 when Authorization header is missing", async () => {
      const res = await GET(makeReq("http://localhost/api/agent/tasks"));
      expect(res.status).toBe(401);
      expect(res.headers.get("WWW-Authenticate")).toBe("Bearer");
    });

    it("returns 401 for wrong key, legacy key, query key, or x-agent-key header", async () => {
      const cases = [
        makeReq("http://localhost/api/agent/tasks", { auth: "Bearer wrong-value" }),
        makeReq("http://localhost/api/agent/tasks", { auth: "Basic abc123" }),
        makeReq("http://localhost/api/agent/tasks", { auth: "Bearer vibelist-agent-key-2026" }),
        makeReq(`http://localhost/api/agent/tasks?key=${TEST_ENV_KEY_VALUE}`),
        makeReq("http://localhost/api/agent/tasks", { headers: { "x-agent-key": TEST_ENV_KEY_VALUE } }),
      ];
      for (const req of cases) {
        const res = await GET(req);
        expect(res.status).toBe(401);
      }
    });

    it("returns 500 when Supabase admin env vars are missing", async () => {
      delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      const res = await GET(makeReq("http://localhost/api/agent/tasks", { auth: `Bearer ${TEST_ENV_KEY_VALUE}` }));
      expect(res.status).toBe(500);
    });

    it("resolves target UID via email when AGENT_TARGET_UID is unset", async () => {
      delete process.env.AGENT_TARGET_UID;
      process.env.AGENT_TARGET_EMAIL = "owner@example.com";
      mockUsers.push({ id: TEST_UID, email: "owner@example.com" });
      seedTask({ id: "task-email-1" });

      const res = await GET(makeReq("http://localhost/api/agent/tasks", { auth: `Bearer ${TEST_ENV_KEY_VALUE}` }));
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.count).toBe(1);
    });

    it("returns 400 when no target UID or email is configured", async () => {
      delete process.env.AGENT_TARGET_UID;
      delete process.env.AGENT_TARGET_EMAIL;
      delete process.env.NEXT_PUBLIC_ADMIN_EMAILS;
      const res = await GET(makeReq("http://localhost/api/agent/tasks", { auth: `Bearer ${TEST_ENV_KEY_VALUE}` }));
      expect(res.status).toBe(400);
    });
  });

  describe("GET", () => {
    it("lists non-archived tasks and applies filters", async () => {
      seedTask({ id: "t1", title: "買咖啡", priority: "do-now", status: "todo", tags: ["life"], order: 2 });
      seedTask({ id: "t2", title: "修 bug", priority: "schedule", status: "done", tags: ["work"], order: 1 });
      seedTask({ id: "t3", title: "舊任務", isArchived: true });

      const allRes = await GET(makeReq("http://localhost/api/agent/tasks", { auth: `Bearer ${TEST_ENV_KEY_VALUE}` }));
      expect(allRes.status).toBe(200);
      const allBody = await allRes.json();
      expect(allBody.tasks.map((t: Task) => t.id)).toEqual(["t2", "t1"]);

      const filteredRes = await GET(
        makeReq("http://localhost/api/agent/tasks?priority=do-now&tag=life&search=咖啡", {
          auth: `Bearer ${TEST_ENV_KEY_VALUE}`,
        })
      );
      const filteredBody = await filteredRes.json();
      expect(filteredBody.tasks.map((t: Task) => t.id)).toEqual(["t1"]);

      const withArchivedRes = await GET(
        makeReq("http://localhost/api/agent/tasks?includeArchived=true", {
          auth: `Bearer ${TEST_ENV_KEY_VALUE}`,
        })
      );
      const withArchivedBody = await withArchivedRes.json();
      expect(withArchivedBody.count).toBe(3);
    });

    it("fetches single task by id and returns 404 when missing", async () => {
      seedTask({ id: "single-1", title: "單筆任務" });

      const okRes = await GET(
        makeReq("http://localhost/api/agent/tasks?id=single-1", { auth: `Bearer ${TEST_ENV_KEY_VALUE}` })
      );
      expect(okRes.status).toBe(200);
      expect((await okRes.json()).task.title).toBe("單筆任務");

      const missRes = await GET(
        makeReq("http://localhost/api/agent/tasks?id=nope", { auth: `Bearer ${TEST_ENV_KEY_VALUE}` })
      );
      expect(missRes.status).toBe(404);
    });
  });

  describe("POST", () => {
    it("creates a task and returns 201", async () => {
      const res = await POST(
        makeReq("http://localhost/api/agent/tasks", {
          method: "POST",
          auth: `Bearer ${TEST_ENV_KEY_VALUE}`,
          body: { title: "幫 Muse 建測試任務", priority: "do-now", status: "done", tags: ["muse"] },
        })
      );
      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body.ok).toBe(true);
      expect(body.task.title).toBe("幫 Muse 建測試任務");
      expect(body.task.priority).toBe("do-now");
      expect(body.task.completedAt).toBeTruthy();
      expect(body.task.ownerUid).toBe(TEST_UID);
      expect(mockStore.has(body.task.id)).toBe(true);
    });

    it("rejects invalid body with 400 and duplicate id with 409", async () => {
      const badRes = await POST(
        makeReq("http://localhost/api/agent/tasks", {
          method: "POST",
          auth: `Bearer ${TEST_ENV_KEY_VALUE}`,
          body: { title: "   ", priority: "invalid" },
        })
      );
      expect(badRes.status).toBe(400);

      seedTask({ id: "dup-id" });
      const dupRes = await POST(
        makeReq("http://localhost/api/agent/tasks", {
          method: "POST",
          auth: `Bearer ${TEST_ENV_KEY_VALUE}`,
          body: { id: "dup-id", title: "重複" },
        })
      );
      expect(dupRes.status).toBe(409);
    });
  });

  describe("PATCH", () => {
    it("updates task fields, manages completedAt, and preserves immutable fields", async () => {
      seedTask({ id: "patch-1", title: "舊標題", status: "todo", createdAt: "2026-12-01T00:00:00.000Z" });

      const doneRes = await PATCH(
        makeReq("http://localhost/api/agent/tasks", {
          method: "PATCH",
          auth: `Bearer ${TEST_ENV_KEY_VALUE}`,
          body: { id: "patch-1", title: "新標題", status: "done" },
        })
      );
      expect(doneRes.status).toBe(200);
      const doneBody = await doneRes.json();
      expect(doneBody.task.title).toBe("新標題");
      expect(doneBody.task.createdAt).toBe("2026-12-01T00:00:00.000Z");
      expect(doneBody.task.completedAt).toBeTruthy();

      const reopenRes = await PATCH(
        makeReq("http://localhost/api/agent/tasks", {
          method: "PATCH",
          auth: `Bearer ${TEST_ENV_KEY_VALUE}`,
          body: { id: "patch-1", status: "todo" },
        })
      );
      const reopenBody = await reopenRes.json();
      expect(reopenBody.task.completedAt).toBeUndefined();
    });

    it("returns 400 without id or update fields, and 404 when missing", async () => {
      const noId = await PATCH(
        makeReq("http://localhost/api/agent/tasks", {
          method: "PATCH",
          auth: `Bearer ${TEST_ENV_KEY_VALUE}`,
          body: { title: "缺 ID" },
        })
      );
      expect(noId.status).toBe(400);

      const noFields = await PATCH(
        makeReq("http://localhost/api/agent/tasks", {
          method: "PATCH",
          auth: `Bearer ${TEST_ENV_KEY_VALUE}`,
          body: { id: "patch-1" },
        })
      );
      expect(noFields.status).toBe(400);

      const missing = await PATCH(
        makeReq("http://localhost/api/agent/tasks", {
          method: "PATCH",
          auth: `Bearer ${TEST_ENV_KEY_VALUE}`,
          body: { id: "not-found", title: "新標題" },
        })
      );
      expect(missing.status).toBe(404);
    });
  });

  describe("DELETE", () => {
    it("deletes task by query param or JSON body and handles missing tasks", async () => {
      seedTask({ id: "del-1" });
      seedTask({ id: "del-2" });

      const queryRes = await DELETE(
        makeReq("http://localhost/api/agent/tasks?id=del-1", {
          method: "DELETE",
          auth: `Bearer ${TEST_ENV_KEY_VALUE}`,
        })
      );
      expect(queryRes.status).toBe(200);
      expect(await queryRes.json()).toEqual({ ok: true, deletedId: "del-1" });
      expect(mockStore.has("del-1")).toBe(false);

      const bodyRes = await DELETE(
        makeReq("http://localhost/api/agent/tasks", {
          method: "DELETE",
          auth: `Bearer ${TEST_ENV_KEY_VALUE}`,
          body: { id: "del-2" },
        })
      );
      expect(bodyRes.status).toBe(200);
      expect(await bodyRes.json()).toEqual({ ok: true, deletedId: "del-2" });
      expect(mockStore.has("del-2")).toBe(false);

      const missRes = await DELETE(
        makeReq("http://localhost/api/agent/tasks?id=del-2", {
          method: "DELETE",
          auth: `Bearer ${TEST_ENV_KEY_VALUE}`,
        })
      );
      expect(missRes.status).toBe(404);

      const noIdRes = await DELETE(
        makeReq("http://localhost/api/agent/tasks", {
          method: "DELETE",
          auth: `Bearer ${TEST_ENV_KEY_VALUE}`,
        })
      );
      expect(noIdRes.status).toBe(400);
    });
  });
});

import { describe, it, expect, vi } from "vitest";
import type { CustomTemplate, Task, TaskList } from "@/lib/types";
import {
  applyCustomTemplate,
  buildTemplateFromList,
  applyTemplate,
} from "@/lib/templates";
import {
  normalizeCustomTemplates,
  normalizeSettings,
  MAX_CUSTOM_TEMPLATES,
  MAX_CUSTOM_TEMPLATE_TASKS,
} from "@/lib/rhythmSettings";

function makeTask(over: Partial<Task> & { id: string }): Task {
  return {
    title: "任務",
    priority: "none",
    status: "todo",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    tags: [],
    isArchived: false,
    focusMinutes: 0,
    order: 0,
    ...over,
  } as Task;
}

function makeList(over: Partial<TaskList> = {}): TaskList {
  return {
    id: "list-1",
    name: "我的清單",
    icon: "📋",
    color: "#4457C4",
    order: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...over,
  };
}

describe("normalizeCustomTemplates", () => {
  it("returns undefined for non-array input", () => {
    expect(normalizeCustomTemplates(undefined)).toBeUndefined();
    expect(normalizeCustomTemplates("nope")).toBeUndefined();
    expect(normalizeCustomTemplates({})).toBeUndefined();
  });

  it("keeps a valid template", () => {
    const out = normalizeCustomTemplates([
      { id: "t1", name: "晨間流程", tasks: [{ title: "喝水", priority: "none" }] },
    ]);
    expect(out).toHaveLength(1);
    expect(out?.[0].name).toBe("晨間流程");
    expect(out?.[0].tasks[0].title).toBe("喝水");
  });

  it("drops templates without id, name or tasks", () => {
    const out = normalizeCustomTemplates([
      { name: "無 id", tasks: [{ title: "a", priority: "none" }] },
      { id: "x", tasks: [{ title: "a", priority: "none" }] },
      { id: "y", name: "無任務", tasks: [] },
      { id: "z", name: "壞任務", tasks: [{ title: "   ", priority: "none" }] },
    ]);
    expect(out).toBeUndefined();
  });

  it("drops duplicate ids", () => {
    const out = normalizeCustomTemplates([
      { id: "dup", name: "A", tasks: [{ title: "a", priority: "none" }] },
      { id: "dup", name: "B", tasks: [{ title: "b", priority: "none" }] },
    ]);
    expect(out).toHaveLength(1);
    expect(out?.[0].name).toBe("A");
  });

  it("caps the number of templates at 20", () => {
    const many = Array.from({ length: 30 }, (_, i) => ({
      id: `t${i}`,
      name: `模板${i}`,
      tasks: [{ title: "a", priority: "none" }],
    }));
    const out = normalizeCustomTemplates(many);
    expect(out).toHaveLength(MAX_CUSTOM_TEMPLATES);
  });

  it("caps tasks per template at 30", () => {
    const tasks = Array.from({ length: 50 }, (_, i) => ({
      title: `任務${i}`,
      priority: "none",
    }));
    const out = normalizeCustomTemplates([{ id: "big", name: "大模板", tasks }]);
    expect(out?.[0].tasks).toHaveLength(MAX_CUSTOM_TEMPLATE_TASKS);
  });

  it("falls back to priority none for invalid priority", () => {
    const out = normalizeCustomTemplates([
      { id: "p", name: "壞優先級", tasks: [{ title: "a", priority: "urgent" }] },
    ]);
    expect(out?.[0].tasks[0].priority).toBe("none");
  });

  it("clamps offsetDays into 0..365", () => {
    const out = normalizeCustomTemplates([
      { id: "d", name: "日期", tasks: [{ title: "a", priority: "none", offsetDays: 9999 }] },
      { id: "d2", name: "負日期", tasks: [{ title: "a", priority: "none", offsetDays: -5 }] },
    ]);
    expect(out?.[0].tasks[0].offsetDays).toBe(365);
    expect(out?.[1].tasks[0].offsetDays).toBe(0);
  });

  it("keeps at most one tag", () => {
    const out = normalizeCustomTemplates([
      {
        id: "tg",
        name: "多標籤",
        tags: ["a", "b", "c"],
        tasks: [{ title: "a", priority: "none" }],
      },
    ]);
    expect(out?.[0].tags).toHaveLength(1);
  });

  it("trims name to 40 chars", () => {
    const out = normalizeCustomTemplates([
      { id: "n", name: "x".repeat(80), tasks: [{ title: "a", priority: "none" }] },
    ]);
    expect(out?.[0].name).toHaveLength(40);
  });

  it("rejects invalid color hex but keeps template", () => {
    const out = normalizeCustomTemplates([
      { id: "c", name: "壞色", color: "red", tasks: [{ title: "a", priority: "none" }] },
    ]);
    expect(out).toHaveLength(1);
    expect(out?.[0].color).toBeUndefined();
  });
});

describe("normalizeSettings integration", () => {
  it("keeps valid customTemplates through normalizeSettings", () => {
    const s = normalizeSettings({
      wakeTime: "08:00",
      customTemplates: [{ id: "t1", name: "流程", tasks: [{ title: "a", priority: "none" }] }],
    });
    expect(s.customTemplates).toHaveLength(1);
  });

  it("drops invalid customTemplates through normalizeSettings", () => {
    const s = normalizeSettings({ customTemplates: [{ id: "", name: "", tasks: [] }] });
    expect(s.customTemplates).toBeUndefined();
  });
});

describe("buildTemplateFromList", () => {
  const now = new Date(2026, 10, 29);

  it("captures active tasks and their subtasks", () => {
    const list = makeList();
    const tasks = [
      makeTask({ id: "t1", listId: "list-1", title: "主任務", priority: "do-now" }),
      makeTask({ id: "s1", listId: "list-1", parentId: "t1", title: "子任務甲" }),
      makeTask({ id: "s2", listId: "list-1", parentId: "t1", title: "子任務乙" }),
    ];
    const tpl = buildTemplateFromList(list, tasks, { now, id: "custom-x" });
    expect(tpl.id).toBe("custom-x");
    expect(tpl.name).toBe("我的清單");
    expect(tpl.tasks).toHaveLength(1);
    expect(tpl.tasks[0].title).toBe("主任務");
    expect(tpl.tasks[0].priority).toBe("do-now");
    expect(tpl.tasks[0].subTasks).toHaveLength(2);
  });

  it("excludes archived tasks", () => {
    const list = makeList();
    const tasks = [
      makeTask({ id: "t1", listId: "list-1", title: "活的" }),
      makeTask({ id: "t2", listId: "list-1", title: "封存的", isArchived: true }),
    ];
    const tpl = buildTemplateFromList(list, tasks, { now, id: "c" });
    expect(tpl.tasks.map((t) => t.title)).toEqual(["活的"]);
  });

  it("excludes tasks from other lists", () => {
    const list = makeList();
    const tasks = [
      makeTask({ id: "t1", listId: "list-1", title: "本清單" }),
      makeTask({ id: "t2", listId: "list-2", title: "別清單" }),
    ];
    const tpl = buildTemplateFromList(list, tasks, { now, id: "c" });
    expect(tpl.tasks.map((t) => t.title)).toEqual(["本清單"]);
  });

  it("converts future dueDate into offsetDays", () => {
    const list = makeList();
    const tasks = [
      makeTask({ id: "t1", listId: "list-1", title: "未來", dueDate: "2026-12-05" }),
    ];
    const tpl = buildTemplateFromList(list, tasks, { now, id: "c" });
    expect(tpl.tasks[0].offsetDays).toBe(6);
  });

  it("drops past dueDate instead of creating overdue template", () => {
    const list = makeList();
    const tasks = [
      makeTask({ id: "t1", listId: "list-1", title: "過期", dueDate: "2026-01-01" }),
    ];
    const tpl = buildTemplateFromList(list, tasks, { now, id: "c" });
    expect(tpl.tasks[0].offsetDays).toBeUndefined();
  });

  it("returns an empty task list for an empty list", () => {
    const tpl = buildTemplateFromList(makeList(), [], { now, id: "c" });
    expect(tpl.tasks).toHaveLength(0);
  });
});

describe("applyTemplate / applyCustomTemplate sourcePlan wiring", () => {
  function makeCtx() {
    type ApplyCtx = Parameters<typeof applyTemplate>[1];
    const addList = vi.fn<ApplyCtx["addList"]>(() => "list-new");
    const addTask = vi.fn<ApplyCtx["addTask"]>(() => "task-new");
    return { addList, addTask, ctx: { addList, addTask } };
  }

  it("applyTemplate tags tasks with sourcePlan", () => {
    const { addTask, ctx } = makeCtx();
    applyTemplate(
      {
        id: "builtin-1",
        name: "內建",
        description: "",
        icon: "📋",
        color: "#4457C4",
        tags: [],
        tasks: [{ title: "步驟一", priority: "none" }],
      },
      ctx
    );
    expect(addTask).toHaveBeenCalledTimes(1);
    expect(addTask.mock.calls[0][0].sourcePlan).toEqual({
      id: "builtin-1",
      name: "內建",
    });
  });

  it("applyCustomTemplate tags tasks with sourcePlan", () => {
    const { addTask, ctx } = makeCtx();
    const tpl: CustomTemplate = {
      id: "custom-1",
      name: "我的模板",
      tasks: [{ title: "步驟一", priority: "none" }],
    };
    const res = applyCustomTemplate(tpl, ctx);
    expect(res.listId).toBe("list-new");
    expect(res.taskIds).toEqual(["task-new"]);
    expect(addTask.mock.calls[0][0].sourcePlan).toEqual({
      id: "custom-1",
      name: "我的模板",
    });
  });

  it("applyCustomTemplate passes subTasks through", () => {
    const { addTask, ctx } = makeCtx();
    applyCustomTemplate(
      {
        id: "custom-2",
        name: "含子任務",
        tasks: [{ title: "母", priority: "none", subTasks: [{ title: "子" }] }],
      },
      ctx
    );
    const call = addTask.mock.calls[0][0];
    expect(call.subTasks).toHaveLength(1);
    expect(call.subTasks?.[0]?.title).toBe("子");
  });

  it("applyCustomTemplate applies offsetDays to dueDate", () => {
    const { addTask, ctx } = makeCtx();
    applyCustomTemplate(
      {
        id: "custom-3",
        name: "有日期",
        tasks: [{ title: "明天", priority: "none", offsetDays: 1 }],
      },
      { ...ctx, now: new Date(2026, 10, 29) }
    );
    const call = addTask.mock.calls[0][0];
    expect(call.dueDate).toBe("2026-11-30");
  });

  it("applyCustomTemplate keeps at most one tag", () => {
    const { addTask, ctx } = makeCtx();
    applyCustomTemplate(
      {
        id: "custom-4",
        name: "多標籤",
        tags: ["a", "b"],
        tasks: [{ title: "x", priority: "none" }],
      },
      ctx
    );
    expect(addTask.mock.calls[0][0].tags).toEqual(["a"]);
  });
});

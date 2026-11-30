"use client";

import { useApp } from "@/lib/AppContext";
import { AnimatePresence, motion } from "framer-motion";
import { Archive, RotateCcw, Trash2 } from "lucide-react";

/**
 * ArchivedTasksView — 已封存任務列表（可還原或永久刪除）
 */
export function ArchivedTasksView() {
  const { tasks, unarchiveTask, deleteTask } = useApp();
  const archived = tasks.filter((t) => t.isArchived);

  if (archived.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center"
          style={{ background: "var(--surface-muted)" }}
        >
          <Archive className="w-8 h-8" style={{ color: "var(--text-tertiary)" }} />
        </div>
        <p className="text-[14px] font-medium" style={{ color: "var(--text-tertiary)" }}>
          沒有已封存的任務
        </p>
        <p className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
          向左滑動或點擊任務右上角 ⋮ 來封存任務
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-[12px] mb-2" style={{ color: "var(--text-tertiary)" }}>
        {archived.length} 個已封存任務
      </p>
      <AnimatePresence mode="popLayout">
        {archived.map((task) => (
          <motion.div
            key={task.id}
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-3 px-4 py-3 rounded-2xl border group transition-all duration-150"
            style={{
              background: "var(--surface-elevated)",
              borderColor: "var(--border)",
            }}
          >
            {/* Status indicator */}
            <span
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{
                background:
                  task.status === "done"
                    ? "var(--status-success)"
                    : task.priority === "do-now" || task.priority === "schedule"
                      ? "var(--status-danger)"
                      : task.priority === "delegate"
                        ? "var(--status-warning)"
                        : "var(--text-tertiary)",
                opacity: 0.6,
              }}
            />

            {/* Title */}
            <span
              className="flex-1 text-[14px] line-through truncate"
              style={{ color: "var(--text-tertiary)" }}
            >
              {task.title}
            </span>

            {/* Actions */}
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
              <button
                onClick={() => unarchiveTask(task.id)}
                className="p-2 rounded-xl transition-all duration-150 hover:scale-105 active:scale-95"
                style={{ color: "var(--brand)", background: "var(--brand-tint)" }}
                title="還原任務"
                aria-label="還原任務"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  if (window.confirm(`「${task.title}」將永久刪除，無法復原。`))
                    deleteTask(task.id);
                }}
                className="p-2 rounded-xl transition-all duration-150 hover:scale-105 active:scale-95"
                style={{ color: "var(--status-danger)", background: "rgba(239,68,68,0.1)" }}
                title="永久刪除"
                aria-label="刪除任務"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

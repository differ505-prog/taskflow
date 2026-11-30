"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import TaskCommentsInline from "@/components/TaskCommentsInline";
import TaskCommentsDrawer from "@/components/TaskCommentsDrawer";

export interface TaskCommentsSectionProps {
  taskId: string;
  taskTitle: string;
}

/**
 * TaskCommentsSection — 任務留言（內嵌 + 抽屜兩種呈現）
 */
export function TaskCommentsSection({ taskId, taskTitle }: TaskCommentsSectionProps) {
  const [commentsDrawerOpen, setCommentsDrawerOpen] = useState(false);

  return (
    <>
      <div className="relative">
        <button
          type="button"
          onClick={() => setCommentsDrawerOpen(true)}
          className="absolute right-0 top-0 z-10 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] transition-all duration-200 hover:bg-[var(--hover-bg)] active:scale-95"
          style={{ color: "var(--text-tertiary)" }}
          aria-label="開啟留言面板"
          title="於留言面板開啟"
        >
          <ExternalLink className="w-3 h-3" />
          面板
        </button>
        <TaskCommentsInline taskId={taskId} />
      </div>
      <TaskCommentsDrawer
        taskId={taskId}
        taskTitle={taskTitle}
        open={commentsDrawerOpen}
        onClose={() => setCommentsDrawerOpen(false)}
      />
    </>
  );
}

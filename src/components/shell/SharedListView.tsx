"use client";

import { CheckCheck, Zap } from "lucide-react";
import type { Priority, Task } from "@/lib/types";
import { SharedListTaskList } from "@/components/SharedListTaskList";

export interface SharedListViewProps {
  sharedListId: string;
  ownerName: string | undefined;
  sharedListTasks: Task[];
  sharedFilteredTasks: Task[];
  explicitlyShowingDone: boolean;
  isReadOnlyShared: boolean;
  selectedTaskId: string | null;
  completedExpanded: boolean;
  allTags: string[];
  showAddToToday: boolean;
  onSelectTask: (id: string) => void;
  onAddToToday: (id: string) => void;
  onClearStatusFilter: () => void;
  onToggleStatus: (id: string) => void;
  onDelete: (id: string) => void;
  onArchive: (id: string) => void;
  onUpdatePriority: (id: string, priority: Priority) => void;
  onUpdateTags: (id: string, tags: string[]) => void;
  onCompletedExpandedChange: (open: boolean) => void;
  onToggleCompletedExpanded: () => void;
}

/**
 * SharedListView — 共用清單視圖（空狀態 / 篩選無結果 / 任務清單）
 */
export function SharedListView({
  sharedListId,
  ownerName,
  sharedListTasks,
  sharedFilteredTasks,
  explicitlyShowingDone,
  isReadOnlyShared,
  selectedTaskId,
  completedExpanded,
  allTags,
  showAddToToday,
  onSelectTask,
  onAddToToday,
  onClearStatusFilter,
  onToggleStatus,
  onDelete,
  onArchive,
  onUpdatePriority,
  onUpdateTags,
  onCompletedExpandedChange,
  onToggleCompletedExpanded,
}: SharedListViewProps) {
  return (
    <>
      <div className="mb-4">
        <p className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
          由 {ownerName ?? "未知"} 分享
        </p>
      </div>
      {sharedListTasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 gap-3">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center"
            style={{ background: "var(--surface-muted)" }}
          >
            <Zap className="w-8 h-8" style={{ color: "var(--text-tertiary)" }} />
          </div>
          <p className="text-[14px]" style={{ color: "var(--text-tertiary)" }}>
            此清單還沒有任務
          </p>
          <p className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
            使用上方輸入框新增任務
          </p>
        </div>
      ) : sharedFilteredTasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48 gap-3 text-center">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center"
            style={{ background: "var(--surface-muted)" }}
          >
            <CheckCheck className="w-6 h-6" style={{ color: "var(--text-tertiary)" }} />
          </div>
          <p className="text-[14px] font-medium" style={{ color: "var(--text-secondary)" }}>
            此狀態目前沒有任務
          </p>
          <button
            type="button"
            onClick={onClearStatusFilter}
            className="rounded-full px-3 py-1.5 text-[12px] font-medium transition-all duration-200 ease-out hover:scale-[1.02] active:scale-[0.98]"
            style={{ background: "var(--surface-muted)", color: "var(--text-secondary)" }}
          >
            顯示全部任務
          </button>
        </div>
      ) : (
        <SharedListTaskList
          tasks={sharedFilteredTasks}
          explicitlyShowingDone={explicitlyShowingDone}
          isReadOnlyShared={isReadOnlyShared}
          selectedTaskId={selectedTaskId}
          onSelectTask={onSelectTask}
          showAddToToday={showAddToToday}
          onAddToToday={onAddToToday}
          sharedListId={sharedListId}
          onToggleStatus={onToggleStatus}
          onDelete={onDelete}
          onArchive={onArchive}
          onUpdatePriority={onUpdatePriority}
          onUpdateTags={onUpdateTags}
          allTags={allTags}
          completedExpanded={completedExpanded}
          onCompletedExpandedChange={onCompletedExpandedChange}
          onToggleCompletedExpanded={onToggleCompletedExpanded}
        />
      )}
    </>
  );
}

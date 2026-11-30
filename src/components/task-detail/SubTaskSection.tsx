"use client";

import { ChevronDown, ChevronRight, ListChecks, Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { SubTask } from "@/lib/types";
import { sortSubTasks } from "@/utils/subtaskSort";
import { isComposingKey, isComposingSubmit } from "@/utils/imeGuard";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { SwipeableSubTask } from "@/components/SwipeableSubTask";
import { SortableSwipeableSubTask } from "./SortableSwipeableSubTask";

export interface SubTaskSectionProps {
  subTasks: SubTask[];
  editingSubId: string | null;
  subtaskInputValue: string;
  isDoneCollapsed: boolean;
  onSubtaskInputChange: (value: string) => void;
  onAddSubTask: () => void;
  onToggleSubTask: (subId: string) => void;
  onEditSubTask: (subId: string) => void;
  onEditCommit: (subId: string, title: string) => void;
  onDeleteSubTask: (subId: string) => void;
  onToggleDoneCollapse: () => void;
  onDragEnd: (event: DragEndEvent) => void;
  subtaskInputRef: React.RefObject<HTMLInputElement | null>;
}

/**
 * SubTaskSection — 子任務區塊（新增 + 拖曳排序 + 已完成折疊）
 */
export function SubTaskSection({
  subTasks,
  editingSubId,
  subtaskInputValue,
  isDoneCollapsed,
  onSubtaskInputChange,
  onAddSubTask,
  onToggleSubTask,
  onEditSubTask,
  onEditCommit,
  onDeleteSubTask,
  onToggleDoneCollapse,
  onDragEnd,
  subtaskInputRef,
}: SubTaskSectionProps) {
  // 只拖「未完成」區;已完成區維持摺疊不動
  const subTaskSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const sorted = sortSubTasks(subTasks);
  const todoSubs = sorted.filter((s) => s.status !== "done");
  const doneSubs = sorted.filter((s) => s.status === "done");

  return (
    <div className="rounded-xl p-4" style={{ background: "var(--surface-muted)" }}>
      <div className="flex items-center gap-1.5 mb-3">
        <ListChecks className="w-3.5 h-3.5" style={{ color: "var(--text-tertiary)" }} />
        <label className="text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>
          子任務 ({doneSubs.length}/{subTasks.length})
        </label>
        <span className="ml-auto text-[11px]" style={{ color: "var(--text-tertiary)" }}>
          自動儲存
        </span>
      </div>
      <form
        className="flex gap-2 mb-3"
        onSubmit={(e) => {
          if (isComposingSubmit(e)) return;
          e.preventDefault();
          onAddSubTask();
        }}
      >
        <input
          ref={subtaskInputRef}
          type="text"
          enterKeyHint="send"
          value={subtaskInputValue}
          onChange={(e) => onSubtaskInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (!isComposingKey(e) && e.key === "Enter") {
              e.preventDefault();
              onAddSubTask();
            }
          }}
          placeholder="新增子任務…（貼網址會自動變連結）"
          className="input flex-1"
          style={{ fontSize: 16, padding: "8px 12px" }}
        />
        <Button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            if (subtaskInputValue.trim()) onAddSubTask();
          }}
          onMouseDown={(e) => e.preventDefault()}
          variant="ghost"
          size="icon-sm"
          icon={<Check className="w-4 h-4" />}
          aria-label="新增子任務（送出）"
          className="cursor-pointer active:scale-95 transition-transform"
        />
      </form>

      {/* O-008:子任務拖曳排序 — 只拖未完成區 */}
      <DndContext
        sensors={subTaskSensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
      >
        <SortableContext items={todoSubs.map((s) => s.id)} strategy={verticalListSortingStrategy}>
          {todoSubs.map((sub) => (
            <SortableSwipeableSubTask
              key={sub.id}
              sub={sub}
              isEditing={editingSubId === sub.id}
              onToggle={() => onToggleSubTask(sub.id)}
              onEdit={() => onEditSubTask(sub.id)}
              onEditCommit={(title) => onEditCommit(sub.id, title)}
              onDelete={() => onDeleteSubTask(sub.id)}
            />
          ))}
        </SortableContext>
      </DndContext>

      {doneSubs.length > 0 && (
        <div
          className="mt-1.5 pt-1.5 border-t border-dashed"
          style={{ borderColor: "var(--border)" }}
        >
          <button
            type="button"
            onClick={onToggleDoneCollapse}
            className="flex items-center gap-1 text-[11px] font-medium transition-colors hover:opacity-80"
            style={{ color: "var(--text-tertiary)" }}
            aria-expanded={!isDoneCollapsed}
            aria-label={
              isDoneCollapsed
                ? `展開 ${doneSubs.length} 項已完成子任務`
                : `摺疊 ${doneSubs.length} 項已完成子任務`
            }
          >
            {isDoneCollapsed ? (
              <ChevronRight className="w-3 h-3" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3 h-3" aria-hidden="true" />
            )}
            <span>已完成 ({doneSubs.length})</span>
          </button>
          {!isDoneCollapsed && (
            <div className="mt-1 flex flex-col gap-0.5">
              {doneSubs.map((sub) => (
                <SwipeableSubTask
                  key={sub.id}
                  sub={sub}
                  isEditing={editingSubId === sub.id}
                  onToggle={() => onToggleSubTask(sub.id)}
                  onEdit={() => onEditSubTask(sub.id)}
                  onEditCommit={(title) => onEditCommit(sub.id, title)}
                  onDelete={() => onDeleteSubTask(sub.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

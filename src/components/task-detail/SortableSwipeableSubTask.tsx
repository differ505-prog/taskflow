"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import type { SubTask } from "@/lib/types";
import { SwipeableSubTask } from "@/components/SwipeableSubTask";

/**
 * SortableSwipeableSubTask — O-008 Sortable 包裹層
 * 只把外層 setNodeRef + 手柄按鈕的 sortable listeners 包進來,內部仍用原 SwipeableSubTask
 */
export function SortableSwipeableSubTask({
  sub,
  isEditing,
  onToggle,
  onEdit,
  onEditCommit,
  onDelete,
}: {
  sub: SubTask;
  isEditing: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onEditCommit: (title: string) => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: sub.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  // 手柄:桌機 hover 才出現,手機永遠顯示(對齊 O-006 SortableListItem)
  // touch-action: none 避 iOS Safari dnd-kit setPointerCapture 衝突
  const handleSetRef = (el: HTMLButtonElement | null) => {
    if (el) {
      el.style.touchAction = "none";
      el.style.userSelect = "none";
    }
  };

  return (
    <div ref={setNodeRef} style={style} className="relative group/sub flex items-center gap-1">
      {/* 拖曳手柄 — sortable 唯一入口,attributes+listeners 全部掛這 */}
      <button
        ref={handleSetRef}
        type="button"
        aria-label={`拖曳排序子任務 ${sub.title}`}
        className="flex-shrink-0 w-5 h-7 flex items-center justify-center rounded-md cursor-grab active:cursor-grabbing opacity-0 group-hover/sub:opacity-100 transition-opacity duration-150"
        style={{ color: "var(--text-tertiary)", touchAction: "none" }}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="w-3.5 h-3.5" />
      </button>

      <div className="flex-1 min-w-0">
        <SwipeableSubTask
          sub={sub}
          isEditing={isEditing}
          onToggle={onToggle}
          onEdit={onEdit}
          onEditCommit={onEditCommit}
          onDelete={onDelete}
        />
      </div>
    </div>
  );
}

"use client";

import { CheckCircle2, Circle, Pin, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

export interface TaskDetailHeaderProps {
  status: string;
  isPinned: boolean;
  showSaved: boolean;
  onClose?: () => void;
  onMarkDone: () => void;
  onTogglePin: () => void;
  onDelete: () => void;
}

/**
 * TaskDetailHeader — 詳情面板頁首（返回 / 完成 / 置頂 / 刪除 / 已儲存回饋）
 */
export function TaskDetailHeader({
  status,
  isPinned,
  showSaved,
  onClose,
  onMarkDone,
  onTogglePin,
  onDelete,
}: TaskDetailHeaderProps) {
  return (
    <div
      className="flex items-center justify-between px-6 py-4 flex-shrink-0 touch-none"
      style={{ borderBottom: "1px solid var(--border)" }}
    >
      <div className="flex items-center gap-2">
        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-[var(--hover-bg)] transition-colors"
            style={{ color: "var(--text-tertiary)" }}
            aria-label="返回"
          >
            <X className="w-5 h-5" />
          </button>
        )}
        <h2 className="text-[15px] font-semibold" style={{ color: "var(--text-primary)" }}>
          任務詳情
        </h2>
      </div>
      <div className="flex items-center gap-2">
        {/* 獨立完成按鈕：隨時可點擊，直接標記為已完成 */}
        <button
          onClick={onMarkDone}
          className="p-2 rounded-xl hover:bg-[var(--hover-success)] transition-colors"
          style={{
            color: status === "done" ? "var(--status-success)" : "var(--text-tertiary)",
          }}
          title={status === "done" ? "已完成" : "標記完成"}
          aria-label={status === "done" ? "已完成" : "標記完成"}
        >
          {status === "done" ? (
            <CheckCircle2 className="w-5 h-5" />
          ) : (
            <Circle className="w-5 h-5" />
          )}
        </button>
        <button
          onClick={onTogglePin}
          className="p-2 rounded-xl hover:bg-[var(--hover-bg)] transition-colors"
          style={{ color: isPinned ? "var(--brand)" : "var(--text-tertiary)" }}
          title={isPinned ? "取消置頂" : "置頂此任務"}
          aria-label={isPinned ? "取消置頂" : "置頂"}
          aria-pressed={isPinned}
        >
          <Pin className="w-4 h-4" fill={isPinned ? "currentColor" : "none"} />
        </button>
        <button
          onClick={onDelete}
          className="p-2 rounded-xl hover:bg-[var(--hover-danger)] transition-colors"
          style={{ color: "var(--status-danger)" }}
          aria-label="刪除任務"
        >
          <Trash2 className="w-4 h-4" />
        </button>
        {/* UX-1: auto-save 視覺回饋 */}
        <AnimatePresence>
          {showSaved && (
            <motion.div
              key="saved"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.2 }}
              className="flex items-center gap-1 pl-1"
            >
              <CheckCircle2
                className="w-4 h-4"
                style={{ color: "var(--status-success)" }}
              />
              <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                已儲存
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

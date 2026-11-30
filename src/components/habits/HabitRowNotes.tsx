"use client";

import { AnimatePresence, motion } from "framer-motion";
import { NotebookPen } from "lucide-react";

export interface HabitRowNotesProps {
  show: boolean;
  isArchived: boolean;
  noteDraft: string;
  savedNote: string;
  onDraftChange: (value: string) => void;
  onSave: () => void;
  /** 收合（還原為已儲存內容） */
  onRevert: () => void;
  onClose: () => void;
}

/**
 * HabitRowNotes — 復盤筆記編輯面板
 */
export function HabitRowNotes({
  show,
  isArchived,
  noteDraft,
  savedNote,
  onDraftChange,
  onSave,
  onRevert,
  onClose,
}: HabitRowNotesProps) {
  return (
    <AnimatePresence>
      {show && !isArchived && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="overflow-hidden mt-2 p-2.5 rounded-xl border"
          style={{
            background: "var(--surface-hover)",
            borderColor: "var(--border)",
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <span
              className="inline-flex items-center gap-1.5 text-[11px] font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              <NotebookPen className="w-3.5 h-3.5" style={{ color: "var(--brand)" }} aria-hidden="true" />
              復盤筆記
            </span>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center min-h-[44px] sm:min-h-[32px] px-2 text-[11px] opacity-60 hover:opacity-100 transition-opacity"
              style={{ color: "var(--text-tertiary)" }}
            >
              關閉
            </button>
          </div>

          <textarea
            value={noteDraft}
            onChange={(e) => onDraftChange(e.target.value)}
            placeholder="今天做了什麼決定 → 結果 → 下次怎麼改"
            rows={3}
            className="w-full resize-none rounded-lg border bg-[var(--surface)] px-2.5 py-2 text-[12px] outline-none focus:border-[var(--brand)]"
            style={{
              color: "var(--text-primary)",
              borderColor: "var(--border)",
            }}
            aria-label="復盤筆記內容"
          />

          <div className="flex items-center justify-end gap-2 mt-2">
            <button
              type="button"
              onClick={onRevert}
              className="inline-flex items-center justify-center min-h-[44px] sm:min-h-[32px] px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-colors hover:bg-[var(--hover-bg)]"
              style={{ color: "var(--text-tertiary)" }}
            >
              收合
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={!noteDraft.trim()}
              className="inline-flex items-center justify-center min-h-[44px] sm:min-h-[32px] px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all disabled:opacity-40"
              style={{ background: "var(--brand)", color: "var(--brand-foreground)" }}
            >
              存下復盤
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

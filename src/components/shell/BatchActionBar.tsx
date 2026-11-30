"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCheck, Trash2, X } from "lucide-react";

export interface BatchActionBarProps {
  batchMode: boolean;
  selectedCount: number;
  onExitBatchMode: () => void;
  onBatchComplete: () => void;
  onBatchDelete: () => void;
}

/**
 * BatchActionBar — 批次動作列（PRO 專屬,僅在 batchMode 顯示）
 */
export function BatchActionBar({
  batchMode,
  selectedCount,
  onExitBatchMode,
  onBatchComplete,
  onBatchDelete,
}: BatchActionBarProps) {
  return (
    <AnimatePresence>
      {batchMode && (
        <motion.div
          key="batch-bar"
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
          className="fixed bottom-0 left-0 right-0 z-40 px-4 pb-[calc(env(safe-area-inset-bottom,0px)+12px)] md:bottom-6 md:px-0"
          role="region"
          aria-label="批次動作"
        >
          <div
            className="max-w-2xl mx-auto rounded-2xl px-4 py-3 flex items-center gap-2"
            style={{
              background: "var(--surface-elevated)",
              boxShadow: "var(--shadow-xl)",
              backdropFilter: "blur(20px)",
            }}
          >
            <button
              onClick={onExitBatchMode}
              className="p-2 rounded-xl transition-colors duration-200 hover:bg-[var(--hover-bg)]"
              style={{ color: "var(--text-tertiary)" }}
              aria-label="退出批次模式"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
            <span
              className="text-[13px] font-medium flex-1 min-w-0 truncate"
              style={{ color: "var(--text-primary)" }}
            >
              已選 {selectedCount} 項
            </span>
            <button
              onClick={onBatchComplete}
              disabled={selectedCount === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12.5px] font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-95"
              style={{
                background: "color-mix(in srgb, var(--status-success) 12%, transparent)",
                color: "var(--status-success)",
              }}
              aria-label="批次標記完成"
            >
              <CheckCheck className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">標記完成</span>
            </button>
            <button
              onClick={onBatchDelete}
              disabled={selectedCount === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12.5px] font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-95"
              style={{
                background: "color-mix(in srgb, var(--status-danger) 12%, transparent)",
                color: "var(--status-danger)",
              }}
              aria-label="批次刪除"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">刪除</span>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

"use client";

import { motion } from "framer-motion";
import { isComposingKey } from "@/utils/imeGuard";

export interface BrainDumpEmptyStateProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
}

/**
 * BrainDumpEmptyState — 收集箱空狀態的「腦內傾倒」輸入區
 */
export function BrainDumpEmptyState({
  value,
  onChange,
  onSubmit,
  textareaRef,
}: BrainDumpEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center flex-1 py-12 px-4">
      <motion.div
        className="w-full max-w-md"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
      >
        <div className="text-center mb-8">
          <h2
            className="text-[20px] font-semibold mb-2"
            style={{ color: "var(--text-primary)" }}
          >
            把腦中的東西倒出來
          </h2>
          <p className="text-[14px]" style={{ color: "var(--text-tertiary)" }}>
            想到什麼就寫什麼,不用組織,不用分類
          </p>
        </div>
        <div className="relative">
          <textarea
            ref={(el) => {
              if (el) {
                textareaRef.current = el;
                setTimeout(() => el.focus(), 100);
              }
            }}
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
            }}
            onKeyDown={(e) => {
              if (isComposingKey(e)) return;
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onSubmit();
                const target = e.target as HTMLTextAreaElement;
                target.style.height = "auto";
              }
            }}
            placeholder="寫下任何東西... 按 Enter 直接變成任務"
            rows={3}
            className="w-full resize-none rounded-2xl px-5 py-4 text-[16px] placeholder:text-[var(--text-tertiary)] focus:outline-none transition-all duration-200"
            style={{
              background: "var(--surface-elevated)",
              border: "1px solid var(--border)",
              boxShadow: "var(--shadow-sm)",
              color: "var(--text-primary)",
              lineHeight: 1.5,
            }}
            onFocus={(e) => {
              e.target.style.borderColor = "var(--brand)";
              e.target.style.boxShadow = "none";
            }}
            onBlur={(e) => {
              e.target.style.borderColor = "var(--border)";
              e.target.style.boxShadow = "var(--shadow-sm)";
            }}
          />
          <div className="mt-3 flex items-center justify-center gap-2">
            <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
              支援自然語言：明天下午3點 #工作 p1
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

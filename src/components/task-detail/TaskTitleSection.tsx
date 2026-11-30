"use client";

import { ExternalLink, Layers, Mic, MicOff } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import type { TaskList } from "@/lib/types";
import { ListChipPicker } from "@/components/ListChipPicker";
import { buildPlanSettingsHref } from "@/lib/sourcePlan";

export interface TaskTitleSectionProps {
  title: string;
  listId: string | undefined;
  lists: TaskList[];
  isRecording: boolean;
  interimText: string;
  voiceError: string | null;
  sourcePlanDisplayName: string | null;
  sourcePlanId: string | null | undefined;
  isSourcePlanPaused: boolean;
  onTitleChange: (value: string) => void;
  onListIdChange: (nextId: string | undefined) => void;
  onToggleVoice: () => void;
  onResetVoice: () => void;
  onClose?: () => void;
}

/**
 * TaskTitleSection — 標題 + 語音輸入 + 清單選擇 + 歸屬模板資訊卡
 */
export function TaskTitleSection({
  title,
  listId,
  lists,
  isRecording,
  interimText,
  voiceError,
  sourcePlanDisplayName,
  sourcePlanId,
  isSourcePlanPaused,
  onTitleChange,
  onListIdChange,
  onToggleVoice,
  onResetVoice,
  onClose,
}: TaskTitleSectionProps) {
  return (
    <div>
      <div className="relative">
        <input
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="任務標題"
          className="w-full text-[16px] font-medium bg-transparent border-none placeholder:text-[var(--text-tertiary)] focus-visible:outline-none"
          style={{ color: "var(--text-primary)" }}
          maxLength={300}
          autoComplete="off"
        />
        {interimText && (
          <span
            className="absolute left-0 top-full mt-1 text-[13px] italic pointer-events-none"
            style={{ color: "var(--text-tertiary)", opacity: 0.7 }}
          >
            {interimText}…
          </span>
        )}
        <motion.button
          type="button"
          onClick={onToggleVoice}
          animate={isRecording ? { scale: [1, 1.15, 1] } : { scale: 1 }}
          transition={isRecording ? { repeat: Infinity, duration: 1.2 } : { duration: 0.2 }}
          className={`absolute right-0 top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-colors ${isRecording ? "recording" : ""}`}
          style={{
            color: isRecording ? "var(--status-danger)" : "var(--text-tertiary)",
            backgroundColor: isRecording ? "rgba(239,68,68,0.08)" : "transparent",
          }}
          aria-label={isRecording ? "停止錄音" : "語音輸入"}
          title={isRecording ? "點擊停止" : "語音輸入標題"}
        >
          {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </motion.button>
      </div>
      {!title.trim() && (
        <p
          className="mt-1 text-[12px] px-2.5 py-1.5 rounded-lg"
          style={{ background: "rgba(239,68,68,0.08)", color: "var(--status-danger)" }}
        >
          標題必填
        </p>
      )}
      <AnimatePresence>
        {voiceError && (
          <motion.p
            key="voice-error"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-1 text-[12px]"
            style={{ color: "var(--status-warning)" }}
            onAnimationComplete={() => {
              setTimeout(() => onResetVoice(), 4000);
            }}
          >
            {voiceError}
          </motion.p>
        )}
      </AnimatePresence>
      <div className="mt-2">
        <ListChipPicker lists={lists} value={listId} onChange={onListIdChange} />
      </div>

      {/* 歸屬模板資訊卡 — 直達模板管理動線（§5a：僅此處提供明確 CTA） */}
      {sourcePlanDisplayName && sourcePlanId && (
        <div
          className="mt-3 rounded-xl p-3 flex items-center justify-between gap-3 flex-wrap"
          style={{
            background: "var(--surface-muted)",
            border: "1px solid var(--border)",
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Layers
              className="w-3.5 h-3.5 flex-shrink-0"
              style={{ color: "var(--brand)" }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                歸屬模板
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className="text-[13px] font-medium truncate max-w-[160px]"
                  style={{ color: "var(--text-primary)" }}
                  title={sourcePlanDisplayName}
                >
                  {sourcePlanDisplayName}
                </span>
                {isSourcePlanPaused && (
                  <span
                    className="text-[11px] px-1.5 py-0.5 rounded-full whitespace-nowrap"
                    style={{
                      background: "var(--surface-hover)",
                      color: "var(--text-tertiary)",
                    }}
                  >
                    休眠中
                  </span>
                )}
              </div>
            </div>
          </div>
          <Link
            href={buildPlanSettingsHref(sourcePlanId)}
            onClick={() => onClose?.()}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-all duration-150 hover:scale-[1.02] active:scale-[0.98] min-h-[44px] sm:min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
            style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
          >
            管理 / 關閉
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}

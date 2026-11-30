"use client";

import { Mic, MicOff, Sparkles, Loader2 } from "lucide-react";
import { NlpPreviewChip } from "@/components/NlpPreviewChip";
import type { ParsedPreview } from "@/components/NlpPreviewChip";
import { isComposingKey } from "@/utils/imeGuard";
import { ProGhostButton } from "@/components/ProGhostButton";

export interface TaskFormTitleSectionProps {
  title: string;
  setTitle: (v: string) => void;
  titleRef: React.RefObject<HTMLInputElement | null>;
  error?: string;
  isRecording: boolean;
  onVoiceInput: () => void;
  isEditing: boolean;
  parsedPreview: ParsedPreview | null;
  previewDismissed: {
    dueDate: boolean;
    dueTime: boolean;
    priority: boolean;
    tags: boolean;
  };
  onDismissPreview: (key: "dueDate" | "dueTime" | "priority" | "tags") => void;
  formatRelativeDate: (iso: string) => string;
  /** AI 粉碎按鈕 */
  shredder: {
    loading: boolean;
    error: string | null;
    isLimitReached: boolean;
    remainingCount: number;
    dailyLimit: number;
  };
  onShred: () => void;
  /** 假門測試 B：無限次 AI 粉碎候補名單 */
  unlimitedShredGhost: {
    handleClick: () => void;
    open: boolean;
    handleJoin: () => void | Promise<void>;
    handleDismiss: () => void;
    dismissed: boolean;
  };
}

/**
 * TaskFormTitleSection — 標題輸入 + 語音輸入 + NLP 即時預覽 + AI 拆解
 */
export function TaskFormTitleSection({
  title,
  setTitle,
  titleRef,
  error,
  isRecording,
  onVoiceInput,
  isEditing,
  parsedPreview,
  previewDismissed,
  onDismissPreview,
  formatRelativeDate,
  shredder,
  onShred,
  unlimitedShredGhost,
}: TaskFormTitleSectionProps) {
  return (
    <>
      <div>
        <label
          className="block mb-2 text-[13px] font-medium"
          style={{ color: "var(--text-secondary)" }}
        >
          任務標題 <span style={{ color: "var(--status-danger)" }}>*</span>
        </label>
        <div className="relative">
          <input
            ref={titleRef}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (isComposingKey(e)) return;
              // Enter → 觸發主表單 submit（title 是 single-line input，Enter 直覺就是送出）
              if (e.key === "Enter") {
                e.preventDefault();
                (e.target as HTMLInputElement).form?.requestSubmit();
              }
            }}
            placeholder="輸入任務名稱"
            className={`input pr-12 ${error ? "input-error" : ""}`}
            aria-invalid={!!error}
            maxLength={200}
            autoComplete="off"
          />
          <button
            type="button"
            onClick={onVoiceInput}
            className={`voice-indicator absolute right-3 ${isRecording ? "recording" : ""}`}
            style={{ top: "calc(50% - 1px)" }}
            aria-label={isRecording ? "停止錄音" : "語音輸入"}
            title={isRecording ? "停止錄音" : "說出任務名稱"}
          >
            {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
        </div>
        {/* A1: NLP 即時預覽 chip — 標題打字時自動解析日期/時間/優先級/標籤 */}
        {!isEditing && (
          <NlpPreviewChip
            parsed={parsedPreview}
            dismissed={previewDismissed}
            onDismiss={onDismissPreview}
            formatRelativeDate={formatRelativeDate}
          />
        )}
        {error && (
          <p
            className="mt-1.5 text-[12px] px-2.5 py-1.5 rounded-lg"
            style={{ background: "rgba(239,68,68,0.08)", color: "var(--status-danger)" }}
          >
            {error}
          </p>
        )}
      </div>

      {/* AI 自動任務拆解 (AI Task Shredder)
          - 與上方 input 分區：用 mt-1（對齊 input error message 間距）+ 視覺換色（中性灰藍）與 mic 紫色拉開
          - 額度未用完：顯示正常按鈕
          - 額度用完：切換為假門測試 B 幽靈按鈕（金色微光 + Lock icon）
          - 嚴禁拖曳：生成的子步驟是單向線性，不用 dnd-kit */}
      <div className="mt-3">
        {shredder.isLimitReached ? (
          <ProGhostButton
            mode="waitlist"
            featureId="infinite_ai"
            tone="glowing"
            variant="inline"
            icon={Sparkles}
            onRequestWaitlist={unlimitedShredGhost.handleClick}
            waitlistOpen={unlimitedShredGhost.open}
            onJoinWaitlist={unlimitedShredGhost.handleJoin}
            onCloseWaitlist={unlimitedShredGhost.handleDismiss}
            dismissed={unlimitedShredGhost.dismissed}
          >
            解鎖無限次粉碎
          </ProGhostButton>
        ) : (
          <button
            type="button"
            onClick={onShred}
            disabled={!title.trim() || shredder.loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-medium transition-all duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            style={{
              background: "var(--surface-hover)",
              color: "var(--text-secondary)",
              border: "1px solid var(--border-hover)",
            }}
            aria-label="用 AI 拆解任務"
            title="把任務拆解成 3-5 個微小步驟，打破啟動癱瘓"
          >
            {shredder.loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden />
                <span>AI 拆解中...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" aria-hidden />
                <span>
                  AI 拆解 ({shredder.remainingCount}/{shredder.dailyLimit})
                </span>
              </>
            )}
          </button>
        )}
        {shredder.error && !shredder.isLimitReached && (
          <p
            className="mt-1.5 text-[11px] px-2.5 py-1 rounded-lg"
            style={{ background: "rgba(239, 68, 68, 0.08)", color: "var(--status-danger)" }}
          >
            {shredder.error}
          </p>
        )}
      </div>
    </>
  );
}

"use client";

import { AlertCircle, Paperclip, ShieldCheck } from "lucide-react";
import type { Attachment, Priority, Task } from "@/lib/types";
import { getEisenhowerVisual } from "@/lib/eisenhower";
import { EisenhowerQuadrantGrid } from "@/components/EisenhowerQuadrantGrid";
import { ProtectedUploadButton } from "@/components/ProtectedUploadButton";
import { TagPanel } from "./TagPanel";

export interface TaskMetaGridProps {
  task: Task;
  priority: Priority;
  tags: string[];
  attachments: Attachment[];
  tagInput: string;
  tagColors: Record<string, string>;
  showTagPanel: boolean;
  showSuggestions: boolean;
  suggestions: string[];
  canDecline: boolean;
  onPriorityChange: (priority: Priority) => void;
  onDecline: () => void;
  onToggleTagPanel: () => void;
  onTagInputChange: (value: string) => void;
  onTagInputFocus: () => void;
  onSelectSuggestion: (tag: string) => void;
  onAddTag: () => void;
  onRemoveTag: (tag: string) => void;
  onTagPanelBlur: () => void;
  onRemoveAttachment: (attachment: Attachment) => void;
  onFilesUploaded: (attachments: Attachment[]) => void;
}

/**
 * TaskMetaGrid — 高頻操作區（優先級艾森豪四象限 + 標籤 + 附件）
 */
export function TaskMetaGrid({
  task,
  priority,
  tags,
  attachments,
  tagInput,
  tagColors,
  showTagPanel,
  showSuggestions,
  suggestions,
  canDecline,
  onPriorityChange,
  onDecline,
  onToggleTagPanel,
  onTagInputChange,
  onTagInputFocus,
  onSelectSuggestion,
  onAddTag,
  onRemoveTag,
  onTagPanelBlur,
  onRemoveAttachment,
  onFilesUploaded,
}: TaskMetaGridProps) {
  const eisenhower = getEisenhowerVisual({ priority, dueDate: task.dueDate });

  return (
    <div className="rounded-xl p-4 space-y-3" style={{ background: "var(--surface-muted)" }}>
      {/* 高頻操作列：優先級 + 標籤 + 附件（grid-cols-12 強制比例，避免側欄擠壓） */}
      <div
        className="grid grid-cols-12 gap-x-3 gap-y-3 items-start relative"
        style={{ zIndex: 30 }}
      >
        {/* 優先級：艾森豪四象限（佔 12/7） */}
        <div className="col-span-12 sm:col-span-7">
          <label
            className="block mb-2 text-[12px] font-medium"
            style={{ color: "var(--text-secondary)" }}
          >
            優先級
          </label>
          <EisenhowerQuadrantGrid priority={priority} onChange={onPriorityChange} />

          {/* Q1 緊急提示：priority=high 且 dueDate 在 24h 內時顯示 */}
          {eisenhower.isUrgent && (
            <div
              className="mt-3 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px]"
              style={{
                background: `${eisenhower.color}12`,
                color: eisenhower.color,
                border: `1px solid ${eisenhower.color}30`,
              }}
            >
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="font-medium">24 小時內緊急</span>
            </div>
          )}

          {/* 🛡️ 勇敢說不 — 注意力防線（僅 Q3 / Q4 且未完成、未封存時出現） */}
          {canDecline && (
            <button
              type="button"
              onClick={onDecline}
              className="mt-3 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-xl text-[12px] font-medium transition-all duration-150 hover:bg-[var(--hover-bg)] active:scale-[0.98]"
              style={{
                color: "var(--text-secondary)",
                border: "1px solid var(--border)",
                background: "var(--surface)",
              }}
              aria-label="勇敢說不 — 這件事不做，把注意力還給自己"
              title="這件事不做，把注意力還給自己"
            >
              <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
              勇敢說不
            </button>
          )}
        </div>

        {/* 標籤：圖示按鈕 + 計數（佔 12/5） */}
        <TagPanel
          tags={tags}
          tagInput={tagInput}
          tagColors={tagColors}
          showTagPanel={showTagPanel}
          showSuggestions={showSuggestions}
          suggestions={suggestions}
          onTogglePanel={onToggleTagPanel}
          onInputChange={onTagInputChange}
          onInputFocus={onTagInputFocus}
          onSelectSuggestion={onSelectSuggestion}
          onAddTag={onAddTag}
          onRemoveTag={onRemoveTag}
          onBlurOutside={onTagPanelBlur}
        />

        {/* 附件：獨立一行,放在 EisenhowerGrid 下方 */}
        <div className="col-span-12">
          <div className="flex items-center gap-2 mb-1.5">
            <label className="text-[12px] font-medium" style={{ color: "var(--text-secondary)" }}>
              附件
            </label>
            {attachments.length > 0 && (
              <span
                className="text-[11px] px-1.5 py-0.5 rounded-full tabular-nums"
                style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
              >
                {attachments.length}
              </span>
            )}
          </div>
          <ProtectedUploadButton
            existingAttachments={attachments}
            onRemoveAttachment={onRemoveAttachment}
            onFilesUploaded={onFilesUploaded}
            buttonIcon={<Paperclip className="w-4 h-4" />}
          />
        </div>
      </div>
    </div>
  );
}

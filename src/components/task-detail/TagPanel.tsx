"use client";

import { X, Tag as TagIcon } from "lucide-react";
import { isComposingKey } from "@/utils/imeGuard";

export interface TagPanelProps {
  tags: string[];
  tagInput: string;
  tagColors: Record<string, string>;
  showTagPanel: boolean;
  showSuggestions: boolean;
  suggestions: string[];
  onTogglePanel: () => void;
  onInputChange: (value: string) => void;
  onInputFocus: () => void;
  onSelectSuggestion: (tag: string) => void;
  onAddTag: () => void;
  onRemoveTag: (tag: string) => void;
  onBlurOutside: () => void;
}

/**
 * TagPanel — 標籤選擇與管理（圖示按鈕 + 建議清單 + 已套用標籤）
 */
export function TagPanel({
  tags,
  tagInput,
  tagColors,
  showTagPanel,
  showSuggestions,
  suggestions,
  onTogglePanel,
  onInputChange,
  onInputFocus,
  onSelectSuggestion,
  onAddTag,
  onRemoveTag,
  onBlurOutside,
}: TagPanelProps) {
  return (
    <div
      className="col-span-12 sm:col-span-5 flex-1 relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) onBlurOutside();
      }}
    >
      <label
        className="block mb-1.5 text-[12px] font-medium"
        style={{ color: "var(--text-secondary)" }}
      >
        標籤
      </label>
      <button
        type="button"
        onClick={onTogglePanel}
        className="flex items-center gap-1.5 px-3 py-2 rounded-xl border transition-colors w-full"
        style={{
          background: "var(--surface)",
          borderColor: "var(--border)",
          color: tags.length > 0 ? "var(--brand)" : "var(--text-tertiary)",
        }}
        aria-label="管理標籤"
        aria-expanded={showTagPanel}
      >
        <TagIcon className="w-4 h-4" />
        <span className="text-[13px] flex-1 text-left">
          {tags.length > 0 ? `${tags.length} 個標籤` : "新增標籤"}
        </span>
      </button>
      {/* 標籤輸入面板 */}
      {showTagPanel && (
        <div
          className="absolute left-0 top-full mt-1 z-20 rounded-xl p-3 min-w-[260px]"
          style={{
            background: "var(--surface)",
            boxShadow: "var(--shadow-lg)",
            border: "1px solid var(--border)",
          }}
        >
          <input
            type="text"
            value={tagInput}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (isComposingKey(e)) return;
              if (e.key === "Enter") {
                e.preventDefault();
                onAddTag();
              }
              if (e.key === "Escape") onBlurOutside();
            }}
            onFocus={onInputFocus}
            placeholder="新增標籤..."
            className="input w-full text-[13px] mb-2"
            maxLength={50}
          />
          {showSuggestions && suggestions.length > 0 && (
            <div className="space-y-1 mb-2">
              {suggestions.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onSelectSuggestion(tag)}
                  className="w-full flex items-center gap-2 px-2 py-1.5 text-left rounded-lg transition-colors hover:bg-[var(--surface-hover)]"
                >
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ background: tagColors[tag] || "var(--tag-default)" }}
                  />
                  <span className="text-[12px]" style={{ color: "var(--text-primary)" }}>
                    {tag}
                  </span>
                </button>
              ))}
            </div>
          )}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px]"
                  style={{
                    background: tagColors[tag] ? `${tagColors[tag]}20` : "var(--tag-default-tint)",
                    color: tagColors[tag] || "var(--tag-default)",
                  }}
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => onRemoveTag(tag)}
                    className="hover:text-red-500"
                    aria-label={`移除標籤 ${tag}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

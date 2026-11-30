"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Hash, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { isComposingKey } from "@/utils/imeGuard";

export interface TaskFormTagsProps {
  tagInput: string;
  setTagInput: (v: string) => void;
  tags: string[];
  setTags: (v: string[]) => void;
  tagColors: Record<string, string>;
  showSuggestions: boolean;
  suggestions: string[];
  highlightedIndex: number;
  setHighlightedIndex: React.Dispatch<React.SetStateAction<number>>;
  setShowSuggestions: (v: boolean) => void;
  updateTagSuggestions: (input: string) => void;
  addTag: () => void;
  selectSuggestion: (tag: string) => void;
}

/**
 * TaskFormTags — 標籤自動完成輸入 + 已選標籤 chips
 *
 * 鍵盤：Enter 選取建議／新增、↑↓ 移動高亮、Esc 關閉下拉。
 */
export function TaskFormTags({
  tagInput,
  setTagInput,
  tags,
  setTags,
  tagColors,
  showSuggestions,
  suggestions,
  highlightedIndex,
  setHighlightedIndex,
  setShowSuggestions,
  updateTagSuggestions,
  addTag,
  selectSuggestion,
}: TaskFormTagsProps) {
  return (
    <div>
      <label
        className="block mb-2 text-[13px] font-medium"
        style={{ color: "var(--text-secondary)" }}
      >
        標籤
      </label>
      <div className="relative">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Hash
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
              style={{ color: "var(--text-tertiary)" }}
              aria-hidden="true"
            />
            <input
              type="text"
              value={tagInput}
              onChange={(e) => {
                setTagInput(e.target.value);
                updateTagSuggestions(e.target.value);
              }}
              onKeyDown={(e) => {
                if (isComposingKey(e)) return;
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (highlightedIndex >= 0 && suggestions[highlightedIndex]) {
                    selectSuggestion(suggestions[highlightedIndex]);
                  } else {
                    addTag();
                  }
                }
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setHighlightedIndex((i) => Math.min(i + 1, suggestions.length));
                }
                if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setHighlightedIndex((i) => Math.max(i - 1, -1));
                }
                if (e.key === "Escape") {
                  setShowSuggestions(false);
                }
              }}
              onFocus={() => {
                if (tagInput.trim()) updateTagSuggestions(tagInput);
              }}
              placeholder="輸入或選擇標籤"
              className="input flex-1 pl-9"
              maxLength={50}
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={addTag}
            aria-label="新增標籤"
            className="flex-shrink-0"
          >
            <Plus className="w-4 h-4" />
          </Button>
        </div>

        {/* Auto-complete dropdown */}
        <AnimatePresence>
          {showSuggestions && (
            <motion.div
              className="absolute left-0 right-0 z-20 mt-1 rounded-xl overflow-hidden"
              style={{
                background: "var(--surface)",
                boxShadow: "var(--shadow-lg)",
                border: "1px solid var(--border)",
              }}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
            >
              {suggestions.length > 0 ? (
                suggestions.map((tag, i) => {
                  const color = tagColors[tag] || "#3B82F6";
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => selectSuggestion(tag)}
                      className="w-full flex items-center gap-2 px-3 py-2.5 text-left transition-colors"
                      style={{
                        background:
                          highlightedIndex === i ? "var(--surface-hover)" : "transparent",
                      }}
                    >
                      <div
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ background: color }}
                      />
                      <span className="text-[13px]" style={{ color: "var(--text-primary)" }}>
                        {tag}
                      </span>
                    </button>
                  );
                })
              ) : tagInput.trim() ? (
                <button
                  type="button"
                  onClick={addTag}
                  className="w-full flex items-center gap-2 px-3 py-2.5 text-left transition-colors hover:bg-[var(--surface-hover)]"
                >
                  <Plus className="w-4 h-4" style={{ color: "var(--brand)" }} />
                  <span className="text-[13px]" style={{ color: "var(--brand)" }}>
                    建立新標籤「{tagInput.trim()}」
                  </span>
                </button>
              ) : null}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-3">
          {tags.map((tag) => {
            const color = tagColors[tag] || "#3B82F6";
            return (
              <span
                key={tag}
                className="tag-chip"
                style={{
                  background: `${color}15`,
                  color: color,
                  border: `1px solid ${color}25`,
                }}
              >
                {tag}
                <button
                  type="button"
                  onClick={() => setTags(tags.filter((t) => t !== tag))}
                  className="p-0.5 rounded-full hover:text-red-500"
                  aria-label={`移除標籤 ${tag}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

"use client";

import { AlignLeft, Plus } from "lucide-react";
import { TextWithLinks } from "@/components/TextWithLinks";

export interface DescriptionSectionProps {
  description: string;
  isEditingDesc: boolean;
  isDescExpanded: boolean;
  onChange: (value: string) => void;
  onStartEditing: () => void;
  onStopEditing: () => void;
  onExpand: () => void;
  onCollapse: () => void;
}

/**
 * DescriptionSection — 任務描述區（可展開長文、貼網址自動變連結）
 */
export function DescriptionSection({
  description,
  isEditingDesc,
  isDescExpanded,
  onChange,
  onStartEditing,
  onStopEditing,
  onExpand,
  onCollapse,
}: DescriptionSectionProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <AlignLeft className="w-3.5 h-3.5" style={{ color: "var(--text-tertiary)" }} />
          <label className="text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>
            描述
          </label>
          {description.length > 500 && !isEditingDesc && (
            <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
              {description.length} / 10000
            </span>
          )}
        </div>
        {!isEditingDesc && description === "" && (
          <button
            type="button"
            onClick={onStartEditing}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-[12px] font-medium transition-all duration-200 ease-out hover:bg-black/5 active:scale-[0.98]"
            style={{ color: "var(--text-secondary)" }}
            aria-label="新增描述"
          >
            <Plus className="w-3 h-3" />
            新增
          </button>
        )}
      </div>
      {isEditingDesc ? (
        <>
          <textarea
            value={description}
            onChange={(e) => onChange(e.target.value)}
            onBlur={onStopEditing}
            placeholder="任務描述（貼網址會自動變連結）"
            rows={6}
            className="input resize-y"
            style={{ minHeight: 160 }}
            maxLength={10000}
            autoFocus
          />
          <div className="text-right text-[11px] mt-1" style={{ color: "var(--text-tertiary)" }}>
            {description.length} / 10000
          </div>
        </>
      ) : (
        <div
          onClick={() => {
            onStartEditing();
            onExpand();
          }}
          className="rounded-md px-3 py-2.5 text-[14px] cursor-text transition-all duration-200 ease-out"
          style={{
            background: "var(--surface-elevated)",
            color: description ? "var(--text-primary)" : "var(--text-tertiary)",
            border: "1px solid var(--border)",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            minHeight: 160,
          }}
        >
          {description ? (
            <>
              <TextWithLinks
                text={
                  description.length > 800 && !isDescExpanded
                    ? description.slice(0, 800)
                    : description
                }
                linkClassName="text-[var(--brand)] bg-[var(--brand-tint)] px-1 rounded underline underline-offset-2 transition-colors duration-150"
              />
              {description.length > 800 && !isDescExpanded && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onExpand();
                  }}
                  className="block mt-2 text-[12px] font-medium transition-colors duration-150"
                  style={{ color: "var(--brand)" }}
                >
                  ...展開（剩 {description.length - 800} 字）
                </button>
              )}
              {description.length > 800 && isDescExpanded && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCollapse();
                  }}
                  className="block mt-2 text-[12px] font-medium transition-colors duration-150"
                  style={{ color: "var(--brand)" }}
                >
                  收合
                </button>
              )}
            </>
          ) : (
            <span>任務描述（貼網址會自動變連結）</span>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, X, RefreshCw, Plus, Star, Pencil } from "lucide-react";
import {
  Drawer,
  DrawerTitle,
  DrawerBody,
  DrawerFooter,
} from "@/components/ui/Drawer";

/**
 * AIShredPreviewSheet — AI 任務拆解 預覽抽屜
 *
 * UX 哲學 (§1 / §4 對齊):
 * - 拆解 ≠ 結果,是「討論的開始」(ADHD 友善)。使用者必須能在接受前微調。
 * - 首條聚焦:AI 設計第一步是「物理上最簡單的動作」,UI 要視覺強化
 *   (粗體 + Star icon + 強調色),呼應 ADHD 啟動癱瘓。
 * - 重新生成扣額度(共用 3 次/日),鼓勵接受合理結果而非浪費 API。
 *
 * 互動:
 * - ✏️ 單條編輯
 * - 🗑️ 單條刪除
 * - ➕ 新增一條
 * - 🔄 重新生成(扣 1 次)
 * - 全部接受 → 寫入子任務清單
 * - 取消 → 不寫入
 *
 * 注意:
 * - 不耦合 useAIShredder hook:此元件純展示/互動,shred/regenerate 由父層傳入。
 * - 「未輸入標題」會擋 API 呼叫,UI 顯示提示但不鎖按鈕(讓空狀態看起來像「尚未拆解」)。
 * - 抽屜手勢由 vaul 提供(跟手下拉 / Esc / 點遮罩關閉),編輯態不誤關。
 */
export interface AIShredPreviewSheetProps {
  /** 是否顯示 */
  open: boolean;
  /** 關閉 sheet (不清除步驟由父層決定) */
  onClose: () => void;
  /** 拆解後步驟(由父層 useAIShredder.steps 提供) */
  steps: string[] | null;
  /** 正在呼叫 AI */
  loading: boolean;
  /** 是否能重新生成(額度未用完) */
  canRegenerate: boolean;
  /** 額度提示文字 e.g. "剩餘 2 次" */
  remainingHint?: string;
  /** 重新生成:觸發一次新的 AI 拆解(扣額度) */
  onRegenerate: () => void;
  /** 全部接受:把這些步驟寫入子任務清單 */
  onAccept: (steps: string[]) => void;
}

export function AIShredPreviewSheet({
  open,
  onClose,
  steps,
  loading,
  canRegenerate,
  remainingHint,
  onRegenerate,
  onAccept,
}: AIShredPreviewSheetProps) {
  // 本地編輯副本 — 不直接 mutate props.steps,只有按「全部接受」才 commit
  const [edited, setEdited] = useState<string[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draftValue, setDraftValue] = useState("");
  const editInputRef = useRef<HTMLInputElement>(null);

  // 當 props.steps 變動 → 重置 edited 副本
  useEffect(() => {
    if (steps) setEdited([...steps]);
  }, [steps]);

  // 編輯模式 focus
  useEffect(() => {
    if (editingIndex !== null) {
      // setTimeout 確保 ref 已掛載
      setTimeout(() => editInputRef.current?.focus(), 0);
    }
  }, [editingIndex]);

  const handleEdit = (index: number) => {
    setEditingIndex(index);
    setDraftValue(edited[index] ?? "");
  };

  const commitEdit = () => {
    if (editingIndex === null) return;
    const v = draftValue.trim();
    if (v) {
      const next = [...edited];
      next[editingIndex] = v;
      setEdited(next);
    }
    setEditingIndex(null);
    setDraftValue("");
  };

  const handleDelete = (index: number) => {
    setEdited(edited.filter((_, i) => i !== index));
  };

  const handleAdd = () => {
    setEdited([...edited, ""]);
    const newIndex = edited.length;
    setEditingIndex(newIndex);
    setDraftValue("");
  };

  const handleAccept = () => {
    const filtered = edited.map((s) => s.trim()).filter((s) => s.length > 0);
    if (filtered.length === 0) {
      onClose();
      return;
    }
    onAccept(filtered);
  };

  const handleRegenerateClick = () => {
    if (!canRegenerate || loading) return;
    onRegenerate();
  };

  // 抽屜開關 — 編輯態不誤關(編輯中 Esc / 遮罩點擊只取消編輯)
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      if (editingIndex !== null) {
        setEditingIndex(null);
        setDraftValue("");
        return;
      }
      onClose();
    }
  };

  // 明確關閉按鈕 — 走同一套「編輯態不誤關」邏輯
  const handleCloseClick = () => handleOpenChange(false);

  return (
    <Drawer open={open} onOpenChange={handleOpenChange} maxHeight="85vh">
      {/* Header */}
      <div
        className="flex shrink-0 items-center justify-between px-5 py-3"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <DrawerTitle>AI 拆解建議</DrawerTitle>
          {remainingHint && (
            <span
              className="text-[11px] px-2 py-0.5 rounded-full whitespace-nowrap"
              style={{
                background: "var(--brand-tint)",
                color: "var(--brand)",
              }}
            >
              {remainingHint}
            </span>
          )}
        </div>
        <button
          onClick={handleCloseClick}
          className="flex-shrink-0 inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg hover:bg-[var(--hover-bg)] transition-colors"
          style={{ color: "var(--text-tertiary)" }}
          aria-label="關閉"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <DrawerBody className="pt-3">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Loader2 className="w-7 h-7 animate-spin" style={{ color: "var(--brand)" }} />
            <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
              AI 正在把任務拆成「無腦第一步」…
            </p>
            <p className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
              這通常需要 2-4 秒
            </p>
          </div>
        ) : edited.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-[13px]" style={{ color: "var(--text-tertiary)" }}>
              沒有可接受的步驟。
              <br />
              試試「換一組建議」或新增一條。
            </p>
          </div>
        ) : (
          <ol className="space-y-2">
            {edited.map((step, i) => {
              const isFirst = i === 0;
              const isEditing = editingIndex === i;
              return (
                <li
                  key={i}
                  className="flex items-start gap-2.5 px-3 py-2.5 rounded-xl transition-colors"
                  style={{
                    background: isFirst ? "var(--brand-tint)" : "var(--surface-hover)",
                    border: isFirst ? "1px solid var(--border-hover)" : "1px solid transparent",
                  }}
                >
                  {/* 編號 / 首條星號 */}
                  <div
                    className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold"
                    style={{
                      background: isFirst ? "var(--brand)" : "var(--surface-muted)",
                      color: isFirst ? "var(--brand-foreground)" : "var(--text-tertiary)",
                    }}
                  >
                    {isFirst ? <Star className="w-3 h-3" aria-hidden /> : i + 1}
                  </div>

                  {/* 標題 / 編輯輸入 */}
                  <div className="flex-1 min-w-0">
                    {isEditing ? (
                      <input
                        ref={editInputRef}
                        type="text"
                        value={draftValue}
                        onChange={(e) => setDraftValue(e.target.value)}
                        onKeyDown={(e) => {
                          // 中文 IME 組字期間：Enter 是「確認選字」，不可提交編輯
                          if (e.nativeEvent.isComposing) return;
                          if (e.key === "Enter") {
                            e.preventDefault();
                            commitEdit();
                          }
                          if (e.key === "Escape") {
                            e.preventDefault();
                            setEditingIndex(null);
                            setDraftValue("");
                          }
                        }}
                        onBlur={commitEdit}
                        className="w-full bg-transparent outline-none text-[13px] leading-snug border-b pb-0.5"
                        style={{
                          color: "var(--text-primary)",
                          borderColor: "var(--brand)",
                        }}
                        aria-label={`編輯步驟 ${i + 1}`}
                      />
                    ) : (
                      <p
                        className={`text-[13px] leading-snug ${isFirst ? "font-semibold" : ""}`}
                        style={{ color: "var(--text-primary)" }}
                      >
                        {step}
                        {isFirst && (
                          <span
                            className="ml-1.5 text-[11px] uppercase tracking-wide font-medium"
                            style={{ color: "var(--brand)" }}
                          >
                            第一步
                          </span>
                        )}
                      </p>
                    )}
                  </div>

                  {/* 操作 */}
                  {!isEditing && (
                    <div className="flex items-center gap-0.5 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEdit(i)}
                        className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] sm:min-w-[32px] sm:min-h-[32px] rounded-lg hover:bg-[var(--hover-bg)] transition-colors"
                        style={{ color: "var(--text-tertiary)" }}
                        aria-label={`編輯步驟 ${i + 1}`}
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(i)}
                        className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] sm:min-w-[32px] sm:min-h-[32px] rounded-lg hover:bg-[var(--hover-bg)] transition-colors"
                        style={{ color: "var(--text-tertiary)" }}
                        aria-label={`刪除步驟 ${i + 1}`}
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </DrawerBody>

      {/* Actions */}
      {!loading && (
        <DrawerFooter>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] hover:bg-[var(--hover-bg)] transition-colors"
              style={{ color: "var(--text-secondary)" }}
              aria-label="新增一條步驟"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>新增</span>
            </button>
            <button
              type="button"
              onClick={handleRegenerateClick}
              disabled={!canRegenerate || loading}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] hover:bg-[var(--hover-bg)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ color: "var(--text-secondary)" }}
              aria-label="換一組建議(扣除 1 次額度)"
              title={canRegenerate ? "換一組建議(扣除 1 次額度)" : "今日額度已用完"}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>換一組</span>
            </button>
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={handleCloseClick}
              className="px-4 py-2 rounded-xl text-[13px] font-medium hover:bg-[var(--hover-bg)] transition-colors"
              style={{ color: "var(--text-secondary)" }}
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleAccept}
              disabled={edited.length === 0}
              className="px-4 py-2 rounded-xl text-[13px] font-medium transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
              style={{
                background: "var(--brand)",
                color: "var(--brand-foreground)",
              }}
            >
              全部接受 →
            </button>
          </div>
        </DrawerFooter>
      )}
    </Drawer>
  );
}

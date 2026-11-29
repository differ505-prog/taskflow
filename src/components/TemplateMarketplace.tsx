"use client";

import { useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Sparkles,
  X,
  CheckCircle2,
  Loader2,
  Plus,
  Trash2,
  FolderKanban,
} from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/AppContext";
import { useConfirm } from "@/hooks/useConfirm";
import { useRhythmSettings } from "@/hooks/useRhythmSettings";
import {
  TEMPLATES,
  applyTemplate,
  applyCustomTemplate,
  type Template,
} from "@/lib/templates";
import {
  MAX_CUSTOM_TEMPLATES,
  MAX_CUSTOM_TEMPLATE_TASKS,
} from "@/lib/rhythmSettings";
import type { CustomTemplate } from "@/lib/types";
import { logger } from "@/lib/logger";
import { translateError } from "@/lib/errorMessages";
import { Badge } from "@/components/ui/Badge";

interface TemplateMarketplaceProps {
  /** 是否由 SettingsPage 內嵌使用;若 true 會以 section card 形式呈現 */
  embedded?: boolean;
}

const EMOJI_CHOICES = ["📋", "🎯", "⚡", "📚", "🧘", "🧹", "🚀", "💡"] as const;

type PreviewTarget =
  | { kind: "builtin"; template: Template }
  | { kind: "custom"; template: CustomTemplate };

/**
 * 模板工坊（TemplateMarketplace）
 *
 * 自助模板閉環：
 * 1. 「我的模板」：使用者免 IDE 自建 / 刪除 / 套用個人模板（隨 RhythmSettings 雲端同步）
 * 2. 「精選範本」：5 套內建 SOP 一鍵套用
 * 3. 套用時自動掛上 sourcePlan → 接通 SourcePlanBadge、休眠與整套退場
 */
export function TemplateMarketplace({ embedded = false }: TemplateMarketplaceProps) {
  const { addList, addTask } = useApp();
  const confirm = useConfirm();
  const { settings, saveCustomTemplate, removeCustomTemplate } = useRhythmSettings();
  const customTemplates = settings.customTemplates ?? [];

  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);
  const [applyingId, setApplyingId] = useState<string | null>(null);

  // 新建模板表單狀態
  const [isCreating, setIsCreating] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftIcon, setDraftIcon] = useState<string>(EMOJI_CHOICES[0]);
  const [draftLines, setDraftLines] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const isComposingRef = useRef(false);

  const resetForm = () => {
    setDraftName("");
    setDraftIcon(EMOJI_CHOICES[0]);
    setDraftLines("");
    setFormError(null);
    setIsCreating(false);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isComposingRef.current) return;

    const name = draftName.trim();
    if (!name) {
      setFormError("先幫這個模板取個名字");
      return;
    }

    const lines = draftLines
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, MAX_CUSTOM_TEMPLATE_TASKS);

    if (lines.length === 0) {
      setFormError("至少填寫 1 個步驟，每行代表一件事");
      return;
    }

    if (customTemplates.length >= MAX_CUSTOM_TEMPLATES) {
      setFormError(`目前已達 ${MAX_CUSTOM_TEMPLATES} 套上限，可先刪除不常用的模板`);
      return;
    }

    const created: CustomTemplate = {
      id: `custom-${crypto.randomUUID()}`,
      name: name.slice(0, 40),
      icon: draftIcon,
      color: "#4457C4",
      tasks: lines.map((title) => ({
        title: title.slice(0, 100),
        priority: "none",
      })),
      createdAt: new Date().toISOString(),
    };

    saveCustomTemplate(created);
    toast.success(`已建立模板「${created.name}」 ✓`, {
      description: `包含 ${created.tasks.length} 個步驟，隨時可一鍵套用。`,
    });
    resetForm();
  };

  const handleDeleteCustom = async (tpl: CustomTemplate) => {
    const ok = await confirm({
      intent: "delete",
      title: `移除模板「${tpl.name}」`,
      message: "只會移除模板本身，已經套用建立的清單與任務都會保留。",
      tone: "danger",
    });
    if (!ok) return;
    removeCustomTemplate(tpl.id);
    toast.success(`已移除模板「${tpl.name}」`);
  };

  const handleApply = (target: PreviewTarget) => {
    if (applyingId) return;
    const id = target.template.id;
    setApplyingId(id);
    try {
      const result =
        target.kind === "builtin"
          ? applyTemplate(target.template, { addList, addTask })
          : applyCustomTemplate(target.template, { addList, addTask });

      toast.success(
        `已套用「${target.template.name}」，建立 ${result.taskIds.length} 個任務 ✓`,
        { description: "點選左側或選單中的新清單即可開始。" }
      );
      setPreviewTarget(null);
      logger.ns("Templates").info("Applied", {
        kind: target.kind,
        templateId: id,
        listId: result.listId,
        taskIds: result.taskIds,
      });
    } catch (err) {
      logger.ns("Templates").error("Apply failed", { error: err });
      toast.error(translateError(err, "套用失敗，請稍後再試"));
    } finally {
      setApplyingId(null);
    }
  };

  const headerEl = (
    <div className="flex items-start justify-between gap-3 mb-4">
      <div className="flex items-start gap-2.5 min-w-0">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: "var(--brand-tint)" }}
          aria-hidden="true"
        >
          <Sparkles className="w-4 h-4" style={{ color: "var(--brand)" }} />
        </div>
        <div className="min-w-0">
          <p className="text-[14px] font-medium" style={{ color: "var(--text-primary)" }}>
            模板工坊
          </p>
          <p className="text-[12px] mt-0.5" style={{ color: "var(--text-tertiary)" }}>
            建立自己的常用流程，或一鍵套用精選範本
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          setFormError(null);
          setIsCreating((v) => !v);
        }}
        className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl text-[13px] font-medium flex-shrink-0 transition-colors hover:opacity-90"
        style={{
          background: isCreating ? "var(--surface-hover)" : "var(--brand-tint)",
          color: isCreating ? "var(--text-secondary)" : "var(--brand)",
        }}
      >
        {isCreating ? (
          <>
            <X className="w-4 h-4" aria-hidden="true" />
            收起
          </>
        ) : (
          <>
            <Plus className="w-4 h-4" aria-hidden="true" />
            新建模板
          </>
        )}
      </button>
    </div>
  );

  const createFormEl = isCreating ? (
    <form
      onSubmit={handleCreateSubmit}
      className="mb-5 rounded-xl p-4 space-y-3.5"
      style={{
        background: "var(--surface-muted)",
        border: "1px solid var(--border)",
      }}
    >
      <div className="space-y-1.5">
        <label
          htmlFor="custom-template-name"
          className="block text-[12px] font-medium"
          style={{ color: "var(--text-secondary)" }}
        >
          模板名稱
        </label>
        <input
          id="custom-template-name"
          type="text"
          value={draftName}
          maxLength={40}
          onChange={(e) => {
            setDraftName(e.target.value);
            if (formError) setFormError(null);
          }}
          onCompositionStart={() => {
            isComposingRef.current = true;
          }}
          onCompositionEnd={() => {
            isComposingRef.current = false;
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              resetForm();
            }
          }}
          placeholder="例如：週五收尾流程、出門前檢查"
          className="input text-[14px]"
        />
      </div>

      <div className="space-y-1.5">
        <span
          className="block text-[12px] font-medium"
          style={{ color: "var(--text-secondary)" }}
        >
          圖示
        </span>
        <div className="flex flex-wrap gap-1.5">
          {EMOJI_CHOICES.map((emoji) => {
            const active = draftIcon === emoji;
            return (
              <button
                key={emoji}
                type="button"
                onClick={() => setDraftIcon(emoji)}
                className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-base transition-colors"
                style={{
                  background: active ? "var(--brand-tint)" : "var(--surface)",
                  border: active
                    ? "1px solid var(--brand)"
                    : "1px solid var(--border)",
                }}
                aria-label={`選擇圖示 ${emoji}`}
                aria-pressed={active}
              >
                {emoji}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="custom-template-steps"
          className="block text-[12px] font-medium"
          style={{ color: "var(--text-secondary)" }}
        >
          任務步驟（每行一件，最多 {MAX_CUSTOM_TEMPLATE_TASKS} 件）
        </label>
        <textarea
          id="custom-template-steps"
          rows={4}
          value={draftLines}
          onChange={(e) => {
            setDraftLines(e.target.value);
            if (formError) setFormError(null);
          }}
          onCompositionStart={() => {
            isComposingRef.current = true;
          }}
          onCompositionEnd={() => {
            isComposingRef.current = false;
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              resetForm();
            }
          }}
          placeholder={"清空收集箱\n挑出明天最重要的一件事\n關掉通知準備休息"}
          className="input text-[13px] resize-y min-h-[96px]"
        />
      </div>

      {formError && (
        <p className="text-[12px]" style={{ color: "var(--status-danger)" }} role="alert">
          {formError}
        </p>
      )}

      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={resetForm}
          className="min-h-[44px] px-4 rounded-xl text-[13px] font-medium transition-colors hover:bg-[var(--hover-bg)]"
          style={{ color: "var(--text-secondary)" }}
        >
          取消
        </button>
        <button
          type="submit"
          className="btn-primary min-h-[44px] px-5 text-[13px] font-medium"
        >
          存成我的模板
        </button>
      </div>
    </form>
  ) : null;

  const myTemplatesEl = (
    <div className="mb-5">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <p className="text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>
            我的模板
          </p>
          <Badge tone={customTemplates.length > 0 ? "brand" : "neutral"}>
            {customTemplates.length}
          </Badge>
        </div>
        <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
          支援清單右鍵「存為模板」
        </span>
      </div>

      {customTemplates.length === 0 ? (
        <div
          className="rounded-xl px-4 py-6 text-center"
          style={{
            background: "var(--surface-muted)",
            border: "1px dashed var(--border-hover)",
          }}
        >
          <div
            className="w-10 h-10 mx-auto mb-2.5 rounded-xl flex items-center justify-center"
            style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
            aria-hidden="true"
          >
            <FolderKanban className="w-5 h-5" />
          </div>
          <p className="text-[13px] font-medium" style={{ color: "var(--text-primary)" }}>
            還沒有自己的模板
          </p>
          <p className="text-[12px] mt-1 mb-3" style={{ color: "var(--text-tertiary)" }}>
            把重複使用的工作流程存下來，下次一鍵展開成新清單。
          </p>
          {!isCreating && (
            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl text-[13px] font-medium transition-colors"
              style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              建立第一個模板
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {customTemplates.map((tpl) => (
            <div
              key={tpl.id}
              className="flex items-center gap-2.5 p-2.5 rounded-xl transition-colors"
              style={{
                background: "var(--surface-muted)",
                border: "1px solid var(--border)",
              }}
            >
              <button
                type="button"
                onClick={() => setPreviewTarget({ kind: "custom", template: tpl })}
                disabled={!!applyingId}
                className="flex-1 min-w-0 flex items-center gap-3 min-h-[44px] text-left rounded-lg px-1 transition-opacity hover:opacity-85 disabled:opacity-60"
                aria-label={`套用自訂模板：${tpl.name}`}
              >
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-lg flex-shrink-0"
                  style={{ background: "var(--brand-tint)" }}
                  aria-hidden="true"
                >
                  {tpl.icon || "📋"}
                </div>
                <div className="flex-1 min-w-0">
                  <p
                    className="text-[13px] font-medium truncate"
                    style={{ color: "var(--text-primary)" }}
                    title={tpl.name}
                  >
                    {tpl.name}
                  </p>
                  <p className="text-[11px] font-mono tabular-nums mt-0.5" style={{ color: "var(--text-tertiary)" }}>
                    {tpl.tasks.length} 個任務 · 點擊套用
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteCustom(tpl)}
                className="flex-shrink-0 inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl transition-colors hover:bg-[var(--hover-danger)]"
                style={{ color: "var(--text-tertiary)" }}
                aria-label={`刪除模板 ${tpl.name}`}
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const builtinEl = (
    <div>
      <p className="text-[13px] font-medium mb-2.5" style={{ color: "var(--text-secondary)" }}>
        精選範本
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {TEMPLATES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setPreviewTarget({ kind: "builtin", template: t })}
            disabled={!!applyingId}
            className="group flex items-center gap-3 p-3 min-h-[44px] rounded-xl text-left transition-all duration-150 active:scale-[0.98] disabled:opacity-60 hover:border-[var(--border-hover)]"
            style={{
              background: "var(--surface-muted)",
              border: "1px solid var(--border)",
            }}
            aria-label={`套用範本：${t.name}`}
          >
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center text-lg flex-shrink-0"
              style={{ background: "var(--brand-tint)" }}
              aria-hidden="true"
            >
              {t.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p
                className="text-[13px] font-medium truncate"
                style={{ color: "var(--text-primary)" }}
                title={t.name}
              >
                {t.name}
              </p>
              <p
                className="text-[11px] mt-0.5 line-clamp-1"
                style={{ color: "var(--text-tertiary)" }}
              >
                {t.description}
              </p>
              <p
                className="text-[11px] font-mono tabular-nums mt-1"
                style={{ color: "var(--text-tertiary)" }}
              >
                {t.tasks.length} 個任務
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );

  const content = (
    <div>
      {headerEl}
      {createFormEl}
      {myTemplatesEl}
      {builtinEl}

      <TemplatePreviewDialog
        target={previewTarget}
        busy={!!applyingId}
        onConfirm={() => previewTarget && handleApply(previewTarget)}
        onClose={() => setPreviewTarget(null)}
      />
    </div>
  );

  if (embedded) return content;

  return <div className="p-5">{content}</div>;
}

function TemplatePreviewDialog({
  target,
  busy,
  onConfirm,
  onClose,
}: {
  target: PreviewTarget | null;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const tpl = target?.template ?? null;

  return (
    <DialogPrimitive.Root
      open={!!tpl}
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className="fixed inset-0 z-[130]"
          style={{
            background: "rgb(0 0 0 / 0.45)",
            backdropFilter: "blur(3px)",
            WebkitBackdropFilter: "blur(3px)",
          }}
        />
        <DialogPrimitive.Content
          className="fixed left-1/2 top-1/2 z-[131] w-[calc(100vw-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-xl)] p-5 outline-none"
          style={{
            background: "var(--surface-elevated)",
            border: "1px solid var(--border)",
            boxShadow: "var(--shadow-xl)",
          }}
        >
          {tpl && (
            <>
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
                    style={{ background: "var(--brand-tint)" }}
                    aria-hidden="true"
                  >
                    {tpl.icon || "📋"}
                  </div>
                  <DialogPrimitive.Title
                    className="text-[15px] font-semibold truncate"
                    style={{ color: "var(--text-primary)" }}
                    title={tpl.name}
                  >
                    {tpl.name}
                  </DialogPrimitive.Title>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={busy}
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl hover:bg-[var(--hover-bg)] transition-colors flex-shrink-0"
                  aria-label="關閉"
                >
                  <X className="w-4 h-4" style={{ color: "var(--text-tertiary)" }} />
                </button>
              </div>

              <DialogPrimitive.Description
                className="text-[13px] mb-3"
                style={{ color: "var(--text-secondary)" }}
              >
                {target?.kind === "builtin"
                  ? target.template.description
                  : "套用後會建立專屬清單，並附上歸屬模板標記方便隨時休眠或退場。"}
              </DialogPrimitive.Description>

              <div className="mb-4">
                <p
                  className="text-[11px] font-medium uppercase tracking-wider mb-2"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  將建立 {tpl.tasks.length} 個任務
                </p>
                <ul className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {tpl.tasks.map((t, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-[13px]"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      <CheckCircle2
                        className="w-4 h-4 mt-0.5 flex-shrink-0"
                        style={{ color: "var(--brand)" }}
                        aria-hidden="true"
                      />
                      <span className="break-words">{t.title}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={busy}
                  className="flex-1 min-h-[44px] py-2.5 rounded-xl text-[13px] font-medium transition-all active:scale-95 disabled:opacity-60 hover:bg-[var(--hover-bg)]"
                  style={{ background: "var(--surface-muted)", color: "var(--text-secondary)" }}
                >
                  先不要
                </button>
                <button
                  type="button"
                  onClick={onConfirm}
                  disabled={busy}
                  className="flex-1 min-h-[44px] py-2.5 rounded-xl text-[13px] font-semibold transition-all active:scale-95 disabled:opacity-60 flex items-center justify-center gap-1.5"
                  style={{ background: "var(--brand)", color: "var(--brand-foreground)" }}
                >
                  {busy ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      套用中...
                    </>
                  ) : (
                    <>套用這組模板</>
                  )}
                </button>
              </div>
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { AlertTriangle, Info } from "lucide-react";

export type ConfirmTone = "danger" | "warning" | "info";

export interface ConfirmOptions {
  title: string;
  message: string;
  impactDetail?: string;
  confirmText?: string;
  cancelText?: string;
  tone?: ConfirmTone;
}

interface ConfirmDialogProps extends ConfirmOptions {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * ConfirmDialog — 以 Radix Dialog primitives 重構
 *
 * - ESC 關閉 / 焦點鎖定 / focus restore / body scroll lock 全部交由 Radix 原生處理
 * - 視覺樣式 100% 沿用既有 Design System Token
 */
export function ConfirmDialog({
  isOpen,
  title,
  message,
  impactDetail,
  confirmText,
  cancelText = "先不要",
  tone = "danger",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const toneMeta: Record<ConfirmTone, { icon: typeof AlertTriangle; ring: string; bg: string; text: string; btn: string }> = {
    danger: {
      icon: AlertTriangle,
      ring: "var(--status-danger)",
      bg: "bg-red-50 dark:bg-red-500/10",
      text: "text-red-600 dark:text-red-400",
      btn: "bg-[var(--status-danger)] hover:opacity-90 text-white",
    },
    warning: {
      icon: AlertTriangle,
      ring: "var(--status-warning)",
      bg: "bg-amber-50 dark:bg-amber-500/10",
      text: "text-amber-600 dark:text-amber-400",
      btn: "bg-[var(--status-warning)] hover:opacity-90 text-white",
    },
    info: {
      icon: Info,
      ring: "var(--brand)",
      bg: "bg-blue-50 dark:bg-blue-500/10",
      text: "text-blue-600 dark:text-blue-400",
      btn: "bg-[var(--brand)] hover:opacity-90 text-white",
    },
  };
  const meta = toneMeta[tone];
  const Icon = meta.icon;

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay
          className="fixed inset-0 z-[200] bg-black/40 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
          style={{ animationDuration: "150ms" }}
        />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 z-[201] w-[calc(100vw-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl shadow-xl focus:outline-none"
          style={{
            background: "var(--surface)",
            border: "1px solid var(--border)",
          }}
          onOpenAutoFocus={(e) => {
            // 預設聚焦「確認」按鈕（與原手寫 focus 行為一致）
            const content = e.currentTarget as HTMLElement | null;
            const confirmBtn = content?.querySelector<HTMLButtonElement>(
              '[data-confirm-dialog-confirm="true"]'
            );
            if (confirmBtn) {
              e.preventDefault();
              confirmBtn.focus();
            }
          }}
        >
          <div className="flex items-start gap-3 p-5 pb-3">
            <div
              className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${meta.bg}`}
            >
              <Icon className={`w-5 h-5 ${meta.text}`} aria-hidden />
            </div>
            <div className="flex-1 min-w-0">
              <Dialog.Title
                className="text-[15px] font-semibold leading-snug"
                style={{ color: "var(--text-primary)" }}
              >
                {title}
              </Dialog.Title>
              <Dialog.Description
                className="mt-1.5 text-[13px] leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                {message}
              </Dialog.Description>
              {impactDetail && (
                <div
                  className="mt-3 px-3 py-2 rounded-lg text-[12px] font-medium"
                  style={{
                    background: "var(--surface-muted)",
                    color: "var(--text-primary)",
                  }}
                >
                  {impactDetail}
                </div>
              )}
            </div>
          </div>
          <div
            className="flex items-center justify-end gap-2 px-5 py-3 border-t"
            style={{ borderColor: "var(--border)" }}
          >
            <Dialog.Close asChild>
              <button
                type="button"
                className="px-4 py-2.5 min-h-[44px] rounded-lg text-[13px] font-medium transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                style={{ color: "var(--text-secondary)" }}
              >
                {cancelText}
              </button>
            </Dialog.Close>
            <button
              data-confirm-dialog-confirm="true"
              type="button"
              onClick={onConfirm}
              className={`px-4 py-2.5 min-h-[44px] rounded-lg text-[13px] font-medium transition-all ${meta.btn} focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none`}
              style={
                {
                  "--tw-ring-color": meta.ring,
                } as React.CSSProperties
              }
            >
              {confirmText}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

"use client";

import { ReactNode, useCallback, useState } from "react";
import * as Popover from "@radix-ui/react-popover";

interface IconPopoverProps {
  trigger: ReactNode;
  children: ReactNode;
  align?: "start" | "end";
  side?: "top" | "bottom";
  className?: string;
  /** 受控模式：傳入後由外部決定開關狀態（未傳則沿用內部 state，向後相容） */
  open?: boolean;
  /** 開關狀態變更回呼（受控模式下必傳） */
  onOpenChange?: (open: boolean) => void;
  /** 為 true 時點擊 trigger 只阻斷冒泡、不開啟 Popover */
  disabled?: boolean;
}

/**
 * IconPopover — 以 Radix Popover primitives 重構的輕量浮層
 *
 * - ESC 關閉 / 點外部關閉 / focus 管理 / 定位避開裁切 全交由 Radix 原生處理
 * - `collisionPadding={8}` 防止 375px 手機版浮層被視窗邊緣裁切
 * - `disabled === true` 時 Trigger 完全不會開啟 Popover
 * - 內部點擊 stopPropagation，避免誤觸父層任務列的點擊事件
 */
export function IconPopover({
  trigger,
  children,
  align = "end",
  side = "bottom",
  className = "",
  open: controlledOpen,
  onOpenChange,
  disabled = false,
}: IconPopoverProps) {
  const [internalOpen, setInternalOpen] = useState(false);

  // 受控模式：外部傳入 open 時以外部為準；否則用內部 state
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;

  /** 統一的開關寫入器：受控模式通知外部，未受控模式更新內部 state */
  const setOpen = useCallback(
    (next: boolean) => {
      // 防呆：disabled 時任何「開啟」請求都要被吃掉。
      // 必要原因：Popover.Trigger asChild 掛在 <span> 上，HTML <span> 不支援
      // 原生 disabled 屬性 → Radix 的 disabled prop 不會阻止點擊觸發 onOpenChange(true)。
      if (disabled && next) return;
      if (!isControlled) {
        setInternalOpen(next);
      }
      onOpenChange?.(next);
    },
    [disabled, isControlled, onOpenChange]
  );

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        asChild
        disabled={disabled}
        onClick={(e) => {
          // disabled 時阻斷冒泡且不開啟
          if (disabled) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
      >
        <span className={`relative inline-flex ${className}`}>{trigger}</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side={side}
          align={align}
          sideOffset={6}
          collisionPadding={8}
          avoidCollisions
          onClick={(e) => e.stopPropagation()}
          className="z-[150] min-w-[180px] overflow-hidden rounded-2xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
          style={{
            background: "var(--surface-elevated)",
            boxShadow: "var(--shadow-lg)",
            border: "1px solid var(--border)",
            animationDuration: "150ms",
          }}
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

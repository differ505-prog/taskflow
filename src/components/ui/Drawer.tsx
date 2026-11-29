"use client";

import * as React from "react";
import { Drawer as DrawerPrimitive } from "vaul";
import { cn } from "@/lib/cn";

/**
 * Drawer — 底部抽屜（vaul 手勢原生）
 *
 * 為什麼用 vaul：
 * - 提供「跟手」的下拉手勢（iOS 原生抽屜體驗），純 CSS 無法可靠實作
 * - 內建 Esc 關閉、點擊遮罩關閉、focus trap、捲動鎖定
 * - 內建 snap points，未來可擴充多段式高度
 *
 * 設計系統對齊：
 * - 表面色 / 邊框 / 陰影全走 CSS Token（深淺主題自動切換）
 * - 頂部拖曳把手條 + safe-area bottom 內距
 * - 無障礙：必須傳入 title（渲染為 DrawerPrimitive.Title）
 */

export interface DrawerProps {
  /** 是否開啟 */
  open: boolean;
  /** 開關狀態變更（使用者拖曳 / Esc / 點遮罩都會觸發） */
  onOpenChange: (open: boolean) => void;
  /** 抽屜內容 */
  children: React.ReactNode;
  /** 只允許從把手條拖曳關閉（內容很長時建議開啟） */
  handleOnly?: boolean;
  /** 客製化內容容器 className */
  className?: string;
  /** 內容最大高度（vh），預設 88vh */
  maxHeight?: string;
}

export function Drawer({
  open,
  onOpenChange,
  children,
  handleOnly = false,
  className,
  maxHeight = "88vh",
}: DrawerProps) {
  return (
    <DrawerPrimitive.Root
      open={open}
      onOpenChange={onOpenChange}
      handleOnly={handleOnly}
      direction="bottom"
      closeThreshold={0.25}
      scrollLockTimeout={500}
    >
      <DrawerPrimitive.Portal>
        <DrawerPrimitive.Overlay
          className="fixed inset-0 z-[120]"
          style={{
            background: "rgb(0 0 0 / 0.4)",
            backdropFilter: "blur(3px)",
            WebkitBackdropFilter: "blur(3px)",
          }}
        />
        <DrawerPrimitive.Content
          className={cn(
            "fixed inset-x-0 bottom-0 z-[121] flex flex-col overflow-hidden outline-none",
            className
          )}
          style={{
            background: "var(--surface-elevated)",
            borderTop: "1px solid var(--border)",
            borderTopLeftRadius: "var(--radius-xl)",
            borderTopRightRadius: "var(--radius-xl)",
            boxShadow: "var(--shadow-xl)",
            maxHeight,
            // vaul 預設對抽屜設 touch-action:none，會連內部捲動一起鎖死。
            // 覆寫為 pan-y：內部可原生捲動，vaul 仍以 shouldDrag 判斷是否接手拖曳。
            touchAction: "pan-y",
            overscrollBehavior: "contain",
          }}
        >
          {/* 頂部拖曳把手條 */}
          <div
            className="flex shrink-0 justify-center pt-2.5 pb-1"
            aria-hidden="true"
          >
            <div
              style={{
                width: 40,
                height: 4,
                borderRadius: 9999,
                background: "var(--text-placeholder)",
                opacity: 0.6,
              }}
            />
          </div>
          {children}
        </DrawerPrimitive.Content>
      </DrawerPrimitive.Portal>
    </DrawerPrimitive.Root>
  );
}

/** Drawer 標題 — 無障礙必要元素（Radix Dialog 會警告缺少 Title） */
export function DrawerTitle({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Title>) {
  return (
    <DrawerPrimitive.Title
      className={cn("text-[15px] font-semibold", className)}
      style={{ color: "var(--text-primary)", ...props.style }}
      {...props}
    />
  );
}

/** Drawer 描述 — 螢幕閱讀器補充說明（選填） */
export function DrawerDescription({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Description>) {
  return (
    <DrawerPrimitive.Description
      className={cn("text-[12px]", className)}
      style={{ color: "var(--text-tertiary)", ...props.style }}
      {...props}
    />
  );
}

/** Drawer 內容區 — 內部捲動 + safe-area bottom */
export function DrawerBody({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-2",
        className
      )}
      style={{ WebkitOverflowScrolling: "touch" }}
      {...props}
    />
  );
}

/** Drawer 底部動作列 — safe-area bottom 內距 */
export function DrawerFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "shrink-0 flex items-center gap-2 border-t px-5 py-3 safe-bottom",
        className
      )}
      style={{ borderColor: "var(--border)" }}
      {...props}
    />
  );
}

export default Drawer;

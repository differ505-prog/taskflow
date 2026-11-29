import * as React from "react";
import { cn } from "@/lib/cn";

/**
 * Card — 基礎卡片容器
 *
 * 設計系統對齊 (docs/DESIGN_SYSTEM.md)：
 * - 圓角 var(--radius-lg) = 16px
 * - 陰影 var(--shadow-xs)，hover 提升到 var(--shadow-md)
 * - 深淺主題完全走 CSS Token，無硬編碼色塊
 */
export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 內距尺寸 */
  padding?: "none" | "sm" | "md" | "lg";
  /** 是否支援 hover 浮起互動 */
  interactive?: boolean;
  /** 是否使用 elevated 表面色（浮層用） */
  elevated?: boolean;
}

const PADDING: Record<NonNullable<CardProps["padding"]>, string> = {
  none: "",
  sm: "p-3",
  md: "p-4",
  lg: "p-5",
};

export function Card({
  padding = "md",
  interactive = false,
  elevated = false,
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-lg)] shadow-[var(--shadow-xs)] border border-[var(--border)]",
        PADDING[padding],
        interactive &&
          "transition-[box-shadow,border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)] hover:border-[var(--border-hover)]",
        className
      )}
      style={{
        background: elevated ? "var(--surface-elevated)" : "var(--surface)",
        ...props.style,
      }}
      {...props}
    />
  );
}

export default Card;

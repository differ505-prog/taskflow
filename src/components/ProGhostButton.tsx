"use client";

/**
 * ProGhostButton — 幽靈按鈕共用元件（單一來源）
 *
 * 用途：在 UI 表面放置「看得到但不能直接用」的 Pro 功能按鈕。
 * 兩種模式：
 * - `mode="upgrade"`：已定義但被角色鎖住的 Pro 功能 → 點擊開 UpgradeModal
 * - `mode="waitlist"`：尚未推出的 Pro 功能假門 → 點擊開 UpgradeModal(waitlist 模式)
 *
 * 設計原則（§5 DRY + §25 對齊）：
 * - 統一封裝 useFeatureGate + 點擊追蹤
 * - 呼叫端只需傳 feature / featureId，不用各自寫 modal state
 * - 視覺採用 Lock 圖示 + subtle gradient（不搶眼，符合 §3 色彩紀律）
 *
 * @example
 *   <ProGhostButton feature="cloud-attachments" variant="icon" label="附件" />
 *   <ProGhostButton feature="ai-task-decompose" variant="cta">
 *     ✨ AI 拆解
 *   </ProGhostButton>
 *   <ProGhostButton mode="waitlist" featureId="infinite_focus" variant="cta">
 *     無限心流
 *   </ProGhostButton>
 */

import { Lock, BellRing, type LucideIcon } from "lucide-react";import type { ReactNode } from "react";
import { useFeatureGate } from "@/hooks/useFeatureGate";
import { UpgradeModal, type GhostFeatureId } from "@/components/UpgradeModal";

type ProGhostVariant = "icon" | "cta" | "inline" | "card";
/** waitlist 模式的視覺變體：muted（低調灰）/ glowing（金紫微光） */
export type GhostTone = "muted" | "glowing";

interface ProGhostButtonProps {
  /** upgrade 模式：useFeatureGate 的功能 ID */
  feature?: Parameters<typeof useFeatureGate>[0];
  /** waitlist 模式：假門功能 ID（決定 Modal 文案） */
  featureId?: GhostFeatureId;
  /** 模式，預設 "upgrade" */
  mode?: "upgrade" | "waitlist";
  /** 按鈕內容（icon variant 不需填，自動用 Lock） */
  children?: ReactNode;
  /** waitlist 模式：主圖示（預設 Lock） */
  icon?: LucideIcon;
  variant?: ProGhostVariant;
  /** waitlist 模式：視覺變體 */
  tone?: GhostTone;
  /** icon variant 的 aria-label */
  label?: string;
  /** 額外 className */
  className?: string;
  /** 額外 tooltip（會覆蓋預設的 PRO 專屬描述） */
  title?: string;
  /** 按鈕 disabled（不只是 free 鎖定，業務上也許要 disable） */
  disabled?: boolean;
  /** waitlist 模式：是否已加入候補（顯示「已記錄」徽章，避免「按鍵故障」誤判） */
  dismissed?: boolean;
  /** waitlist 模式：點擊時開啟候補 Modal */
  onRequestWaitlist?: () => void;
  /** waitlist 模式：Modal 「加入候補名單」回呼 */
  onJoinWaitlist?: () => void | Promise<void>;
  /** waitlist 模式：Modal 關閉回呼 */
  onCloseWaitlist?: () => void;
  /** waitlist 模式：Modal 是否開啟（由 useGhostButton 管理時傳入） */
  waitlistOpen?: boolean;
  /** 額外 style（覆蓋 tone 樣式） */
  style?: React.CSSProperties;
}

const variantStyles: Record<ProGhostVariant, string> = {
  icon:
    "p-2 rounded-xl transition-all duration-150 disabled:opacity-40 enabled:hover:bg-black/5",
  cta:
    "inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-all duration-150 hover:scale-[1.02] active:scale-[0.98]",
  inline:
    "inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[12px] font-medium transition-colors",
  card:
    "card px-4 py-3 flex items-center gap-3 cursor-pointer transition-all duration-200 hover:scale-[1.01]",
};

const variantColors: Record<ProGhostVariant, React.CSSProperties> = {
  icon: { color: "var(--text-tertiary)" },
  cta: { background: "var(--surface-muted)", color: "var(--text-secondary)" },
  inline: { background: "var(--surface-muted)", color: "var(--text-secondary)" },
  card: {},
};

/** waitlist 模式的視覺樣式：muted 灰色低調 / glowing 金紫微光 */
const waitlistToneStyles: Record<GhostTone, React.CSSProperties> = {
  muted: {
    background: "rgba(148, 163, 184, 0.04)",
    color: "rgba(148, 163, 184, 0.8)",
    border: "1px solid rgba(148, 163, 184, 0.15)",
  },
  glowing: {
    background: "linear-gradient(135deg, rgba(251, 191, 36, 0.12), rgba(139, 92, 246, 0.18))",
    color: "#fbbf24",
    border: "1px solid rgba(251, 191, 36, 0.35)",
    boxShadow: "0 0 16px -2px rgba(139, 92, 246, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.05) inset",
  },
};

/** 已加入候補的降級樣式（保留「與眾不同」訊號，不要灰掉到看不出是 Pro） */
const dismissedToneStyles: Record<GhostTone, React.CSSProperties> = {
  muted: {
    background: "transparent",
    color: "rgba(148, 163, 184, 0.5)",
    border: "1px dashed rgba(148, 163, 184, 0.2)",
  },
  glowing: {
    background: "linear-gradient(135deg, rgba(251, 191, 36, 0.06), rgba(139, 92, 246, 0.10))",
    color: "rgba(251, 191, 36, 0.65)",
    border: "1px dashed rgba(251, 191, 36, 0.4)",
  },
};

export function ProGhostButton({
  feature,
  featureId,
  mode = "upgrade",
  children,
  icon: Icon = Lock,
  variant = "icon",
  tone = "muted",
  label,
  className = "",
  title,
  disabled,
  dismissed = false,
  onRequestWaitlist,
  onJoinWaitlist,
  onCloseWaitlist,
  waitlistOpen = false,
  style,
}: ProGhostButtonProps) {
  const isWaitlist = mode === "waitlist";

  // upgrade 模式才需要 feature gate（waitlist 模式不依賴角色）
  const gate = useFeatureGate(isWaitlist ? undefined : feature);
  const isLocked = isWaitlist ? disabled : gate.locked || disabled;

  const handleClick = () => {
    if (isWaitlist) {
      onRequestWaitlist?.();
      return;
    }
    gate.requestUnlock();
  };

  const tooltipText = isWaitlist
    ? (title ?? (dismissed ? "已加入提醒 — 1 週內不再彈窗（此為尚未推出的 Pro 功能）" : `${featureId ?? "Pro 功能"} · 尚未推出`))
    : (title ?? (isLocked ? `${feature} · PRO 專屬` : feature));

  const toneStyle = isWaitlist
    ? (dismissed ? dismissedToneStyles[tone] : waitlistToneStyles[tone])
    : undefined;

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={isLocked}
        title={tooltipText}
        aria-label={label ?? tooltipText}
        data-feature-id={featureId}
        data-dismissed={dismissed ? "true" : "false"}
        data-mode={mode}
        className={`${variantStyles[variant]} disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
        style={{ ...variantColors[variant], ...toneStyle, ...style }}
      >
        {variant === "icon" ? (
          <Icon className="w-4 h-4" aria-hidden="true" />
        ) : (
          <>
            {isWaitlist && dismissed ? (
              <BellRing className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" data-testid="ghost-button-subscribed-badge" />
            ) : (
              <Icon className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
            )}
            {children}
          </>
        )}
      </button>

      {isWaitlist ? (
        <UpgradeModal
          mode="waitlist"
          waitlistFeature={featureId}
          isOpen={waitlistOpen}
          onClose={() => onCloseWaitlist?.()}
          onJoin={onJoinWaitlist}
        />
      ) : (
        <UpgradeModal
          isOpen={gate.upgradeModalOpen}
          onClose={gate.closeUpgradeModal}
          feature={feature}
        />
      )}
    </>
  );
}

"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, Lock, ArrowRight, BellRing } from "lucide-react";
import type { ProFeature } from "@/hooks/useFeatureGate";
import { track } from "@/lib/analytics";

/**
 * GhostFeatureId — 假門（Fake Door）測試的功能 ID
 *
 * 這是「看得到但還沒做出來」的 Pro 功能清單，對應文案見 WAITLIST_COPY。
 * 與 useFeatureGate 的 ProFeature 是兩套 namespace：
 * - ProFeature：已定義但被角色鎖住的功能（admin/pro/beta 可用）
 * - GhostFeatureId：尚未推出、僅收集候補意願的功能
 */
export type GhostFeatureId =
  | "time_bar"
  | "infinite_ai"
  | "pro_themes"
  | "body_doubling"
  | "infinite_focus";

export interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** 觸發這個 modal 的功能（決定說明文案）— upgrade 模式使用 */
  feature?: ProFeature;
  /**
   * 模式：
   * - "upgrade"（預設）：已定義功能的鎖定提示，CTA 為「升級 PRO」（停用狀態，避免虛假承諾）
   * - "waitlist"：尚未推出的 Pro 功能假門，CTA 為「加入 Pro 候補名單」/「先不用了，謝謝」
   */
  mode?: "upgrade" | "waitlist";
  /** waitlist 模式的功能 ID（決定標題與內文） */
  waitlistFeature?: GhostFeatureId;
  /** waitlist 模式 CTA「加入候補名單」回呼 */
  onJoin?: () => void | Promise<void>;
}

const FEATURE_COPY: Record<ProFeature, { title: string; description: string }> = {
  "advanced-tags": {
    title: "進階標籤管理後台",
    description: "解鎖「標籤管理模組」。全域重新命名、自訂 HEX 顏色、查看任務計數統計與合併標籤。讓整理強迫症患者心甘情願買單。",
  },
  "stats-dashboard": {
    title: "統計儀表板",
    description: "深度洞察你的任務完成率、優先級分布與工作節奏。",
  },
  "cloud-attachments": {
    title: "雲端檔案與富文本評論",
    description: "S3 / Supabase Storage 拖曳上傳附件，搭配富文本編輯器撰寫任務備註與協作留言。",
  },
  "storage-cleaner": {
    title: "空間清理器",
    description: "列出大檔案供一鍵刪除，釋放儲存空間。",
  },
  "zip-backup": {
    title: "ZIP 輕量備份",
    description: "打包舊專案為 ZIP 下載回本機，隨時隨地掌握你的資料主權。",
  },
  "storage-expansion": {
    title: "加大儲存空間",
    description: "+10GB 額外空間，告別滿載焦慮，讓你盡情保存所有重要檔案。",
  },
  "karma-mode": {
    title: "心靈還債引擎 · Karma Mode",
    description: "結合記帳概念，設定虧損與渴望獎勵，靠打勾好習慣填平赤字。信用血條會因拖延而扣血，完成任務累積 Karma。",
  },
  "domino-tasks": {
    title: "漸進式專案解鎖模組 · Task Dependency",
    description: "前置任務打勾，後置任務動態解鎖彈出。蔡加尼克效應驅動你完成每一個環節。",
  },
};

/** 5 組 GhostFeatureId 對應文案（SSOT） */
const WAITLIST_COPY: Record<GhostFeatureId, { title: string; body: string }> = {
  time_bar: {
    title: "⏳ 時間感知魔法醞釀中...",
    body: "「你發現了未來的 Pro 版能力!魔力消耗條將抽象的時間具象化為色塊倒數,徹底治癒時間盲。想第一時間獲得解鎖通知嗎?」",
  },
  infinite_ai: {
    title: "✨ 無限粉碎魔法醞釀中...",
    body: "「你發現了未來的 Pro 版能力!解除每日 3 次限制,讓 AI 成為你大腦永遠的外接運算單元,告別啟動癱瘓。想第一時間獲得解鎖通知嗎?」",
  },
  pro_themes: {
    title: "👑 Pro 版專屬功能醞釀中...",
    body: "「你發現了未來的 Pro 版能力！解鎖專屬主題、自訂稱號，以及極致降噪的深黑模式。想第一時間獲得解鎖通知嗎？」",
  },
  body_doubling: {
    title: "🎧 無聲專注室醞釀中...",
    body: "「你發現了未來的隱藏空間！沒有語音、沒有鏡頭、零社交壓力。這是一個與全球用戶一起無聲專注的虛擬空間。想第一時間獲得解鎖通知嗎？」",
  },
  infinite_focus: {
    title: "⏳ 解鎖 25 分鐘限制醞釀中...",
    body: "「你發現了未來的 Pro 版能力！免費版心流計時器每 25 分鐘自動停止音樂;Pro 版將解除這層限制,讓音樂與心流無縫接軌。想第一時間獲得解鎖通知嗎？」",
  },
};

/**
 * Upgrade / Waitlist CTA Modal
 *
 * 當 free 用戶點擊 PRO 專屬功能時彈出。
 * 設計原則（§1 Stripe 骨架）：
 * - 留白充足、單一聚焦 CTA
 * - 無實體邊框,陰影柔和
 * - 標題/內文 size 對比清晰
 * - 顏色遵循品牌色 tokens（PRO 用 #F59E0B）
 *
 * waitlist 模式（假門測試）額外遵守：
 * - 🚫 禁止欺騙感 — 標題用「正在醞釀...」誠實幽默地表達
 * - 🚫 禁止付費要求 — Modal 內絕不出現信用卡 / Email 輸入欄位
 * - 兩個 CTA：主按鈕「加入 Pro 候補名單」+ 次按鈕「先不用了，謝謝」
 *
 * @example
 *   const gate = useFeatureGate("tag-rename");
 *   <UpgradeModal isOpen={gate.upgradeModalOpen} onClose={gate.closeUpgradeModal} feature="tag-rename" />
 *
 *   <UpgradeModal mode="waitlist" waitlistFeature="infinite_focus" isOpen={open} onClose={close} onJoin={join} />
 */
export function UpgradeModal({
  isOpen,
  onClose,
  feature,
  mode = "upgrade",
  waitlistFeature,
  onJoin,
}: UpgradeModalProps) {
  const [joining, setJoining] = useState(false);

  const copy = feature ? FEATURE_COPY[feature] : null;
  const waitlistCopy = waitlistFeature ? WAITLIST_COPY[waitlistFeature] : null;

  // Painted Door 埋點：modal 打開時記錄一次
  useEffect(() => {
    if (isOpen && feature && mode === "upgrade") {
      track("painted_door_clicked", { feature, timestamp: Date.now() });
    }
  }, [isOpen, feature, mode]);

  // Esc 關閉（支援 upgrade 與 waitlist 全模式鍵盤無障礙）
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.isComposing) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  // §15.4 背景 scroll lock（僅 waitlist 模式，避免干擾 upgrade 輕量 modal）
  useEffect(() => {
    if (!isOpen || mode !== "waitlist") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen, mode]);

  const handleJoin = async () => {
    if (joining) return;
    setJoining(true);
    try {
      if (onJoin) await onJoin();
    } finally {
      setJoining(false);
      onClose();
    }
  };

  if (mode === "waitlist") {
    return (
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="pro-waitlist-backdrop"
            className="fixed inset-0 z-[90] flex items-center justify-center px-4"
            style={{ background: "rgba(15, 23, 42, 0.55)", backdropFilter: "blur(8px)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            onClick={onClose}
            role="presentation"
          >
            <motion.div
              key="pro-waitlist-panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby="pro-waitlist-title"
              aria-describedby="pro-waitlist-desc"
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-[min(440px,calc(100vw-32px))] overflow-hidden rounded-3xl"
              style={{
                // 深灰玻璃擬物 — 不要純黑
                background:
                  "linear-gradient(180deg, rgba(30, 41, 59, 0.92) 0%, rgba(15, 23, 42, 0.95) 100%)",
                backdropFilter: "blur(20px)",
                boxShadow:
                  "0 24px 64px -12px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.08) inset",
              }}
            >
              {/* 星空裝飾 — 微弱光點,呼應「星空中醞釀」文案 */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-40"
                style={{
                  backgroundImage:
                    "radial-gradient(1px 1px at 12% 18%, rgba(167, 139, 250, 0.6), transparent), radial-gradient(1px 1px at 78% 28%, rgba(96, 165, 250, 0.5), transparent), radial-gradient(1px 1px at 42% 72%, rgba(167, 139, 250, 0.5), transparent), radial-gradient(1px 1px at 88% 84%, rgba(96, 165, 250, 0.4), transparent), radial-gradient(1px 1px at 22% 88%, rgba(255, 255, 255, 0.5), transparent)",
                }}
              />

              <div className="relative px-7 pt-8 pb-6 text-center">
                {/* 圖示 — 星芒 + 紫色微光 */}
                <div
                  aria-hidden
                  className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(139, 92, 246, 0.2), rgba(59, 130, 246, 0.15))",
                    boxShadow: "0 0 24px -4px rgba(139, 92, 246, 0.4)",
                  }}
                >
                  <Sparkles className="h-7 w-7" style={{ color: "#a78bfa" }} strokeWidth={1.8} />
                </div>

                <h2
                  id="pro-waitlist-title"
                  className="mb-3 text-balance text-[19px] font-semibold leading-snug text-white"
                >
                  {waitlistCopy?.title ?? "Pro 功能醞釀中..."}
                </h2>

                <p
                  id="pro-waitlist-desc"
                  className="mb-7 text-balance text-[14px] leading-relaxed text-slate-300"
                >
                  {waitlistCopy?.body ?? "這是一個尚未推出的 Pro 功能，加入候補即可優先收到解鎖通知。"}
                </p>

                {/* CTA 主按鈕 — 紫色漸層(對應幽靈按鈕同色系) */}
                <button
                  type="button"
                  onClick={handleJoin}
                  disabled={joining}
                  className="mb-2 w-full rounded-2xl px-5 py-3 text-[14px] font-semibold text-white transition-all duration-200 ease-out hover:scale-[1.01] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100"
                  style={{
                    background: "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
                    boxShadow:
                      "0 8px 24px -6px rgba(139, 92, 246, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.1) inset",
                  }}
                >
                  {joining ? "加入中..." : "加入 Pro 候補名單"}
                </button>

                {/* 次按鈕 — 中性 ghost,符合 §4 微互動 */}
                <button
                  type="button"
                  onClick={onClose}
                  disabled={joining}
                  className="w-full rounded-2xl px-5 py-3 text-[14px] font-medium text-slate-400 transition-all duration-200 ease-out hover:bg-white/5 hover:text-slate-200 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  先不用了，謝謝
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="upgrade-modal-overlay"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0, 0, 0, 0.45)", backdropFilter: "blur(6px)" }}
          onClick={(e) => e.target === e.currentTarget && onClose()}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="upgrade-modal-title"
        >
          <motion.div
            key="upgrade-modal-card"
            className="relative w-full max-w-sm rounded-3xl p-8 text-center"
            style={{ background: "var(--surface-elevated)", boxShadow: "var(--shadow-xl)" }}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              className="absolute top-3 right-3 p-2 rounded-lg hover:bg-black/5 transition-colors"
              style={{ color: "var(--text-tertiary)" }}
              aria-label="關閉"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Icon */}
            <div
              className="w-14 h-14 mx-auto mb-5 rounded-2xl flex items-center justify-center"
              style={{ background: "rgba(245, 158, 11, 0.12)" }}
            >
              <Lock className="w-6 h-6" style={{ color: "#F59E0B" }} aria-hidden="true" />
            </div>

            {/* PRO badge */}
            <span
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wide mb-3"
              style={{ background: "rgba(245, 158, 11, 0.12)", color: "#F59E0B" }}
            >
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              PRO 專屬
            </span>

            {/* Title */}
            <h2 id="upgrade-modal-title" className="text-[19px] font-semibold mb-2" style={{ color: "var(--text-primary)" }}>
              {copy?.title ?? "升級 PRO"}
            </h2>

            {/* Description */}
            <p className="text-[13.5px] leading-relaxed mb-7" style={{ color: "var(--text-secondary)" }}>
              {copy?.description ?? "解鎖所有進階功能,提升你的工作效率。"}
            </p>

            {/* Single CTA（disabled，避免虛假承諾） */}
            <button
              type="button"
              disabled
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-[14px] font-medium opacity-60 cursor-not-allowed"
              style={{ background: "rgba(245, 158, 11, 0.12)", color: "#F59E0B" }}
              aria-label="升級 PRO（敬請期待）"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              升級 PRO
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <p className="mt-4 text-[11px]" style={{ color: "var(--text-tertiary)" }}>
              敬請期待 · 目前免費體驗所有現有功能
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** 已加入候補的徽章圖示（供 ProGhostButton 重用，避免重複 SVG） */
export function WaitlistSubscribedBadge({ className }: { className?: string }) {
  return <BellRing className={className ?? "h-3 w-3 opacity-80"} aria-hidden data-testid="ghost-button-subscribed-badge" />;
}

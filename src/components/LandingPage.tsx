"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useAuth } from "@/lib/AuthContext";
import { AUTH_PROVIDERS } from "@/lib/authConfig";
import { translateAuthError } from "@/lib/errorMessages";
import { Loader2, Check, RotateCcw, Sparkles, Timer, Tag } from "lucide-react";
import { Card } from "@/components/ui/Card";

interface LandingPageProps {
  onGuestMode: () => void;
}

/**
 * LandingPage — 商業上市門面
 *
 * 上市成熟度 Step 5 要點：
 * - Google 登入按鈕改為「品牌合規高對比樣式」：白底 / 深字 / 1px 邊框 / 柔和陰影，
 *   絕不把彩色 Google G 壓在藍底上（違反 Google 品牌規範 + WCAG 對比）
 * - 桌機版升級為 max-w-4xl 雙欄；手機版單欄零橫向溢位
 * - 右欄為「可真實互動」的禪模式焦點卡預覽：可打勾完成 / 可重設
 * - 下方 3 張核心價值卡
 * - 文案對齊 VOICE_AND_TONE.md：溫柔、不責備、動詞優先
 * - prefers-reduced-motion 全面尊重
 */

/** Google 官方品牌 G（單色版，用於白底按鈕） */
function GoogleGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.616z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
      />
    </svg>
  );
}

/** 焦點卡預覽的單一任務 */
interface PreviewTask {
  id: string;
  title: string;
  meta: string;
  done: boolean;
}

const INITIAL_PREVIEW_TASKS: PreviewTask[] = [
  { id: "p1", title: "讀完這章", meta: "今天", done: false },
  { id: "p2", title: "寫下下一步", meta: "今天", done: false },
  { id: "p3", title: "回覆那封信", meta: "明天", done: false },
];

export function LandingPage({ onGuestMode }: LandingPageProps) {
  const { signInWithGoogle, signInWithApple, loading: authLoading } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [previewTasks, setPreviewTasks] = useState<PreviewTask[]>(INITIAL_PREVIEW_TASKS);
  // prefers-reduced-motion — 使用者要求減少動態時，所有進場動畫降級為直接顯示
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const err = params.get("error_description") || params.get("error");
    if (err) {
      setError(`登入失敗：${decodeURIComponent(err.replace(/\+/g, " "))}`);
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  const handleGoogle = async () => {
    setError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (e: any) {
      setError(translateAuthError(e));
      setSigningIn(false);
    }
  };

  const handleApple = async () => {
    setError(null);
    setSigningIn(true);
    try {
      await signInWithApple();
    } catch (error: unknown) {
      setError(translateAuthError(error));
      setSigningIn(false);
    }
  };

  const togglePreview = (id: string) => {
    setPreviewTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  const resetPreview = () => setPreviewTasks(INITIAL_PREVIEW_TASKS);

  const doneCount = previewTasks.filter((t) => t.done).length;

  if (authLoading) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center"
        style={{ background: "var(--surface-muted)" }}
      >
        <Loader2 className="w-7 h-7 text-brand animate-spin mb-3" />
        <p className="text-sm" style={{ color: "var(--text-tertiary)" }}>
          準備中...
        </p>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-5 py-10 sm:py-14 overflow-hidden"
      style={{ background: "var(--surface-muted)" }}
    >
      {/* 單一頂部超微漸層 — 與 AuthPage 視覺一致 */}
      <div
        className="fixed inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          background: "radial-gradient(circle at 50% 0%, var(--brand-tint) 0%, transparent 60%)",
        }}
      />

      <div className="relative w-full max-w-4xl">
        {/* ── Logo wordmark ───────────────────────────────── */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-8 sm:mb-10"
        >
          <span
            className="text-[22px] font-semibold tracking-tight"
            style={{ color: "var(--text-primary)" }}
          >
            VibeList
          </span>
        </motion.div>

        {/* ── 雙欄：左文案 + CTA / 右互動預覽 ───────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center">
          {/* 左欄 */}
          <div className="text-center md:text-left">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduceMotion ? { duration: 0 } : { delay: 0.1, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="mb-4"
            >
              <h1
                className="text-[28px] sm:text-[34px] font-semibold leading-[1.25] tracking-[-0.015em] text-balance"
                style={{ color: "var(--text-primary)" }}
              >
                你需要的不是效率工具，<br className="hidden sm:block" />
                <span style={{ color: "var(--brand)" }}>是多巴胺。</span>
              </h1>
            </motion.div>

            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduceMotion ? { duration: 0 } : { delay: 0.22, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="text-[13px] sm:text-[14px] leading-[1.7] tracking-[0.005em] mb-7"
              style={{ color: "var(--text-secondary)" }}
            >
              專為啟動癱瘓設計的極簡防線。
              <br />
              <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                一次只做一件事，其餘先放下。
              </span>
            </motion.p>

            {/* Error message */}
            {error && (
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4 px-4 py-3 rounded-xl text-[13px] text-center w-full"
                style={{
                  background: "var(--status-danger-tint)",
                  color: "var(--status-danger)",
                }}
                role="alert"
              >
                {error}
              </motion.div>
            )}

            {/* Primary CTA: Google — 品牌合規白底高對比樣式 */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduceMotion ? { duration: 0 } : { delay: 0.32, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-[320px] mx-auto md:mx-0"
            >
              <button
                onClick={handleGoogle}
                disabled={signingIn}
                className="w-full flex items-center justify-center gap-3 min-h-[44px] py-3.5 rounded-xl text-[15px] font-medium transition-all duration-200 active:scale-[0.98] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 bg-white dark:bg-[#F5F5F7] text-[#1C1C1E] hover:bg-[#FAFAFA] dark:hover:bg-white"
                style={{
                  border: "1px solid var(--border-hover)",
                  boxShadow: "var(--shadow-sm)",
                }}
              >
                {signingIn ? (
                  <Loader2 className="w-5 h-5 animate-spin" style={{ color: "var(--text-tertiary)" }} />
                ) : (
                  <>
                    <GoogleGlyph />
                    使用 Google 帳號登入
                  </>
                )}
              </button>

              {AUTH_PROVIDERS.apple.enabled && (
                <button
                  type="button"
                  onClick={handleApple}
                  disabled={signingIn}
                  className="mt-3 w-full flex items-center justify-center gap-3 min-h-[44px] py-3.5 rounded-xl text-[15px] font-medium bg-black text-white dark:bg-white dark:text-black transition-all duration-200 hover:opacity-90 active:scale-[0.98] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  {signingIn ? (
                    <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                      <path fill="currentColor" d="M14.94 13.93c-.28.65-.62 1.25-1.02 1.79-.54.73-1.43 1.55-2.31 1.56-.78.01-1.16-.5-2.16-.5s-1.4.49-2.15.51c-.88.02-1.55-.79-2.1-1.52-1.18-1.57-2.09-4.43-.87-6.36.61-.96 1.69-1.57 2.87-1.58.85-.02 1.66.57 2.18.57s1.53-.7 2.59-.6c.44.02 1.69.18 2.49 1.36-.07.04-1.49.87-1.47 2.6.02 2.07 1.81 2.76 1.83 2.77-.02.05-.29.99-.88 1.7zM12.45 4.79c.46-.55.77-1.32.68-2.08-.66.03-1.46.44-1.93 1-.42.49-.79 1.27-.69 2.01.74.06 1.49-.38 1.94-.93z" />
                    </svg>
                  )}
                  使用 Apple 帳號登入
                </button>
              )}

              {/* Guest mode — 低調次按鈕 */}
              <button
                onClick={onGuestMode}
                className="mt-2.5 w-full inline-flex items-center justify-center min-h-[44px] rounded-xl text-[13px] font-medium transition-colors hover:bg-[var(--hover-bg)] active:scale-[0.99]"
                style={{ color: "var(--text-secondary)" }}
              >
                先以訪客體驗
              </button>
            </motion.div>

            <motion.p
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={reduceMotion ? { duration: 0 } : { delay: 0.45, duration: 0.5 }}
              className="mt-4 text-[11px]"
              style={{ color: "var(--text-tertiary)" }}
            >
              開始無壓體驗
            </motion.p>
          </div>

          {/* 右欄 — 可真實互動的禪模式焦點卡預覽 */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={reduceMotion ? { duration: 0 } : { delay: 0.35, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-[340px] mx-auto"
          >
            <div
              className="rounded-2xl overflow-hidden focus-card-hover"
              style={{
                background: "var(--surface)",
                boxShadow: "var(--shadow-lg)",
                border: "1px solid var(--border)",
              }}
            >
              {/* Header */}
              <div
                className="flex items-center justify-between px-4 pt-4 pb-3"
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4" style={{ color: "var(--brand)" }} aria-hidden="true" />
                  <span
                    className="text-[13px] font-medium"
                    style={{ color: "var(--text-primary)" }}
                  >
                    禪模式
                  </span>
                </div>
                <span
                  className="text-[11px] tabular-nums"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  {doneCount} / {previewTasks.length}
                </span>
              </div>

              {/* 任務列表 */}
              <ul className="px-2 pb-2 space-y-1">
                {previewTasks.map((task) => (
                  <li key={task.id}>
                    <button
                      type="button"
                      onClick={() => togglePreview(task.id)}
                      className="w-full flex items-center gap-3 px-2 py-2.5 rounded-xl text-left transition-colors hover:bg-[var(--surface-hover)] active:scale-[0.99]"
                      aria-pressed={task.done}
                      aria-label={`${task.done ? "取消完成" : "完成"}：${task.title}`}
                    >
                      <span
                        className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center transition-colors"
                        style={{
                          background: task.done ? "var(--status-success)" : "transparent",
                          border: task.done
                            ? "1px solid var(--status-success)"
                            : "1.5px solid var(--border-hover)",
                        }}
                      >
                        {task.done && (
                          <Check className="w-3.5 h-3.5" style={{ color: "#FFFFFF" }} aria-hidden="true" />
                        )}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span
                          className="block text-[13px] truncate"
                          style={{
                            color: task.done ? "var(--text-tertiary)" : "var(--text-primary)",
                            textDecoration: task.done ? "line-through" : "none",
                          }}
                        >
                          {task.title}
                        </span>
                        <span
                          className="block text-[11px]"
                          style={{ color: "var(--text-tertiary)" }}
                        >
                          {task.meta}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>

              {/* Glow accent line + 重設 */}
              <div
                className="flex items-center justify-between px-4 pb-4 pt-2"
              >
                <div
                  className="h-0.5 w-16 rounded-full"
                  style={{ background: "var(--brand)" }}
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={resetPreview}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-lg text-[11px] font-medium transition-colors hover:bg-[var(--hover-bg)]"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  重新開始
                </button>
              </div>

              {/* 回饋語句 */}
              <div
                className="px-4 py-2.5 text-[11px]"
                style={{
                  background: "var(--surface-muted)",
                  color: "var(--text-tertiary)",
                  borderTop: "1px solid var(--border)",
                }}
              >
                {doneCount === 0
                  ? "點一格，看看節奏長什麼樣子。"
                  : doneCount === previewTasks.length
                    ? "全部完成，大腦已收到獎賞。"
                    : `已經走了 ${doneCount} 步，慢一點也沒關係。`}
              </div>
            </div>
          </motion.div>
        </div>

        {/* ── 3 張核心價值卡 ───────────────────────────────── */}
        <div className="mt-12 sm:mt-16 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              icon: <Sparkles className="w-4 h-4" />,
              title: "一次只做一件事",
              desc: "禪模式把清單收成一張卡，先完成眼前這一件。",
            },
            {
              icon: <Timer className="w-4 h-4" />,
              title: "心流有節奏",
              desc: "番茄鐘與專注時數，替你守住一段完整時間。",
            },
            {
              icon: <Tag className="w-4 h-4" />,
              title: "放下也算完成",
              desc: "不想做的事先放下，不會一直躺在腦中吵你。",
            },
          ].map((card, i) => (
            <motion.div
              key={card.title}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduceMotion ? { duration: 0 } : { delay: 0.5 + i * 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              <Card padding="none" className="px-4 py-5 text-center">
                <div
                  className="w-9 h-9 mx-auto mb-3 rounded-xl flex items-center justify-center"
                  style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
                  aria-hidden="true"
                >
                  {card.icon}
                </div>
                <p
                  className="text-[13px] font-semibold mb-1.5"
                  style={{ color: "var(--text-primary)" }}
                >
                  {card.title}
                </p>
                <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {card.desc}
                </p>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

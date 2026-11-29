"use client";

import { type ReactNode, type RefObject } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { ListIcon } from "./ListIcon";
import { isComposingKey } from "@/utils/imeGuard";
import { formatFocusDuration } from "@/lib/pomodoroHelpers";
import { ChevronRight, Plus, Share2, Sparkles, Timer, Zap } from "lucide-react";
import type { TaskList, Task } from "@/lib/types";

/**
 * AppShellHeader — 主內容區頂部工具列／頁頭
 *
 * Step 5.3 拆解目標：把 AppShell 內這段 header JSX 抽成 props-driven 子元件，
 * 讓 AppShell 從 2,027 行降到 < 1,500 行，同時 100% 保留：
 * - 頁頭標題 + 清單圖示 + 分享按鈕
 * - 「N 項今天到期 / 逾期」小計
 * - 專注小計（今日專注 + 歷史累計；皆為 0 時完全不佔空間，絕不出現「0 分」）
 * - 375px flex-wrap 換行行為
 * - Quick Add Bar（個人清單）／Shared list Quick Add（編輯者）
 * - 桌面版 header 動作列（禪模式 / 心流計時器 / 新增任務）
 */

/** 頁頭顯示的清單／共享清單資訊 */
export interface AppShellHeaderListInfo {
  currentListId: string | null | undefined;
  currentSharedListId: string | null | undefined;
  currentListName: string | undefined;
  lists: TaskList[];
  sharedLists: Record<
    string,
    { list: { id: string; name: string; icon: string }; ownerName?: string }
  >;
}

export interface AppShellHeaderStats {
  today: number;
  overdue: number;
}

export interface AppShellHeaderFocusSummary {
  todayMinutes: number;
  totalMinutes: number;
}

export interface AppShellHeaderProps {
  listInfo: AppShellHeaderListInfo;
  stats: AppShellHeaderStats;
  focusSummary: AppShellHeaderFocusSummary;
  /** 個人清單的任務（分享按鈕需要） */
  listTasks: Task[];
  /** 目前視圖（inbox 顯示禪模式樣式的「新增任務」） */
  isInboxView: boolean;
  /** 共用清單唯讀（viewer） */
  isReadOnlyShared: boolean;

  onOpenMobileSidebar?: () => void;
  onOpenShareModal?: (list: TaskList, tasks: Task[]) => void;
  onOpenFlowTimer: () => void;
  onOpenNewTask: () => void;

  /** 個人清單 Quick Add */
  quickAddInput: string;
  onQuickAddInputChange: (value: string) => void;
  onQuickAddSubmit: () => void;
  quickAddHint: boolean;
  quickAddRef: RefObject<HTMLInputElement | null>;

  /** 共用清單 Quick Add */
  sharedQuickAddInput: string;
  onSharedQuickAddInputChange: (value: string) => void;
  onSharedQuickAddSubmit: () => void;
  sharedQuickAddRef: RefObject<HTMLInputElement | null>;

  /** 桌面版使用者選單 */
  userMenu?: ReactNode;
}
export function AppShellHeader({
  listInfo,
  stats,
  focusSummary,
  listTasks,
  isInboxView,
  isReadOnlyShared,
  onOpenMobileSidebar,
  onOpenShareModal,
  onOpenFlowTimer,
  onOpenNewTask,
  quickAddInput,
  onQuickAddInputChange,
  onQuickAddSubmit,
  quickAddHint,
  quickAddRef,
  sharedQuickAddInput,
  onSharedQuickAddInputChange,
  onSharedQuickAddSubmit,
  sharedQuickAddRef,
  userMenu,
}: AppShellHeaderProps) {
  const {
    currentListId,
    currentSharedListId,
    currentListName,
    lists,
    sharedLists,
  } = listInfo;

  const sharedListData = currentSharedListId ? sharedLists[currentSharedListId] : undefined;
  const personalList = currentListId ? lists.find((l) => l.id === currentListId) : undefined;

  return (
    <header className="flex-shrink-0 glass sticky top-0 z-30 border-b border-neutral-200/60 dark:border-neutral-800/80">
      <div className="px-4 md:px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Title */}
          <div className="flex items-center gap-3">
            {/* Mobile hamburger */}
            {onOpenMobileSidebar && (
              <button
                onClick={onOpenMobileSidebar}
                className="flex md:hidden p-2.5 rounded-xl press-effect touch-target flex-shrink-0"
                style={{ color: "var(--text-primary)", background: "var(--surface-muted)" }}
                aria-label="開啟側邊欄"
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                  <path d="M2 4.5h14M2 9h14M2 13.5h14" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                </svg>
              </button>
            )}
            {sharedListData && (
              <span className="flex-shrink-0"><ListIcon icon={sharedListData.list.icon} className="w-7 h-7" /></span>
            )}
            {personalList && !currentSharedListId && (
              <span className="flex-shrink-0"><ListIcon icon={personalList.icon} className="w-7 h-7" /></span>
            )}
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-[17px] md:text-[18px] font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>
                {currentListName}
              </h1>
              {currentListId && onOpenShareModal && personalList && (
                <button
                  onClick={() => {
                    onOpenShareModal(personalList, listTasks);
                  }}
                  className="p-1.5 rounded-lg transition-colors duration-200 hover:bg-[var(--hover-bg)]"
                  style={{ color: "var(--text-tertiary)" }}
                  title="分享此清單"
                  aria-label="分享此清單"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              )}
              {!isInboxView && stats.today > 0 && (
                <p className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
                  {stats.today} 項今天到期
                  {stats.overdue > 0 && <span style={{ color: "var(--status-danger)" }}> · {stats.overdue} 項逾期</span>}
                </p>
              )}
              {/* 任務頁頭小計：今日專注 + 歷史累計（皆為 0 時不佔空間） */}
              {(focusSummary.todayMinutes > 0 || focusSummary.totalMinutes > 0) && (
                <p
                  className="text-[12px] inline-flex items-center gap-1 tabular-nums whitespace-nowrap"
                  style={{ color: "var(--text-secondary)" }}
                  aria-label={
                    focusSummary.todayMinutes > 0
                      ? `今日專注 ${formatFocusDuration(focusSummary.todayMinutes)}${
                          focusSummary.totalMinutes > focusSummary.todayMinutes
                            ? `，累計 ${formatFocusDuration(focusSummary.totalMinutes)}`
                            : ""
                        }`
                      : `累計專注 ${formatFocusDuration(focusSummary.totalMinutes)}`
                  }
                >
                  <Timer className="w-3 h-3 flex-shrink-0" style={{ color: "var(--brand)" }} aria-hidden="true" />
                  {focusSummary.todayMinutes > 0 ? (
                    <>
                      <span style={{ color: "var(--brand)" }}>
                        今日專注 {formatFocusDuration(focusSummary.todayMinutes)}
                      </span>
                      {focusSummary.totalMinutes > focusSummary.todayMinutes && (
                        <span>· 累計 {formatFocusDuration(focusSummary.totalMinutes)}</span>
                      )}
                    </>
                  ) : (
                    <span>累計專注 {formatFocusDuration(focusSummary.totalMinutes)}</span>
                  )}
                </p>
              )}
            </div>
          </div>

          {/* Header actions — desktop only (mobile uses FAB) */}
          <div className="hidden md:flex items-center gap-2">
            {userMenu}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-all duration-150 hover:opacity-80"
              style={{ background: "var(--surface-muted)", color: "var(--text-secondary)" }}
              aria-label="進入禪模式：一次只做一件事"
            >
              <Sparkles className="w-4 h-4" />
              <span>禪模式</span>
            </Link>
            <button
              onClick={onOpenFlowTimer}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-all duration-150"
              style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
              aria-label="開啟心流計時器"
            >
              <Timer className="w-4 h-4" />
              <span title="心流計時器">心流計時器</span>
            </button>
            {!currentSharedListId && (
              <Button
                onClick={onOpenNewTask}
                aria-label="新增任務"
                icon={<Plus className="w-4 h-4" />}
                variant={isInboxView ? "ghost" : "primary"}
                className={isInboxView ? "btn-primary-zen" : undefined}
              >
                新增任務
              </Button>
            )}
          </div>
        </div>

        {/* Quick Add Bar — hidden in shared list view */}
        {!currentSharedListId && (
          <div className="mt-3 relative">
            <div className="relative flex items-center">
              <Zap className="absolute left-3.5 w-4 h-4 pointer-events-none" style={{ color: "var(--text-tertiary)" }} />
              <input
                ref={quickAddRef}
                type="text"
                enterKeyHint="send"
                value={quickAddInput}
                onChange={(e) => onQuickAddInputChange(e.target.value)}
                onKeyDown={(e) => {
                  if (isComposingKey(e)) return;
                  if (e.key === "Enter") { e.preventDefault(); onQuickAddSubmit(); }
                  if (e.key === "Escape") { onQuickAddInputChange(""); quickAddRef.current?.blur(); }
                }}
                onFocus={() => {}}
                onBlur={() => {}}
                placeholder="快速新增：明天 3pm 開會 p1 #工作"
                className="input pl-10 pr-10 text-[16px]"
                style={{ touchAction: "manipulation" }}
              />
              {quickAddInput && (
                <button
                  type="button"
                  onClick={onQuickAddSubmit}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    onQuickAddSubmit();
                  }}
                  className="absolute right-2 p-2.5 rounded-lg hover:bg-[var(--hover-bg)] active:scale-95 transition-all duration-150 cursor-pointer"
                  style={{ color: "var(--brand)", touchAction: "manipulation" }}
                  aria-label="送出快速新增"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
            {quickAddHint && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute left-0 top-full mt-1.5 z-20 px-3 py-2 rounded-xl text-[12px] leading-relaxed shadow-md"
                style={{ background: "var(--surface-elevated)", color: "var(--text-secondary)", maxWidth: 360, boxShadow: "var(--shadow-md)" }}
              >
                <span style={{ color: "var(--text-primary)", fontWeight: 500 }}>提示：</span>
                <span>「今天/明天/下週三」設定日期</span>
                <span className="mx-1.5">·</span>
                <span>「p1/p2/p3」設定優先級</span>
                <span className="mx-1.5">·</span>
                <span>「#標籤」加入標籤</span>
                <br />
                <span>「每週三」建立重複任務</span>
              </motion.div>
            )}
          </div>
        )}

        {/* Shared list quick add（viewer 隱藏） */}
        {currentSharedListId && !isReadOnlyShared && (
          <div className="mt-3 relative">
            <div className="relative flex items-center">
              <Zap className="absolute left-3.5 w-4 h-4 pointer-events-none" style={{ color: "var(--text-tertiary)" }} />
              <input
                ref={sharedQuickAddRef}
                type="text"
                value={sharedQuickAddInput}
                onChange={(e) => onSharedQuickAddInputChange(e.target.value)}
                onKeyDown={(e) => {
                  if (isComposingKey(e)) return;
                  if (e.key === "Enter") { e.preventDefault(); onSharedQuickAddSubmit(); }
                  if (e.key === "Escape") { onSharedQuickAddInputChange(""); sharedQuickAddRef.current?.blur(); }
                }}
                placeholder="新增任務至共用清單..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl text-[16px] transition-all duration-150 focus-visible:outline-none"
                style={{
                  background: "var(--surface-muted)",
                  border: "1px solid var(--border)",
                  color: "var(--text-primary)",
                }}
              />
              <button
                onClick={onSharedQuickAddSubmit}
                className="absolute right-2 p-1.5 rounded-lg transition-all"
                style={{ background: "var(--brand)", color: "var(--brand-foreground)" }}
                aria-label="送出快速新增"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

export default AppShellHeader;

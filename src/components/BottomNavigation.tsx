"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Inbox, Sun, CalendarDays, Layers, Tag, BarChart3, Flame,
  Settings, Timer, Sparkles, LogOut, MoreVertical, MoreHorizontal
} from "lucide-react";
import { AppView, TaskList, Task } from "@/lib/types";
import { haptic } from "@/lib/haptics";
import { supabase } from "@/lib/supabase";
import { ListActionMenu } from "@/components/ListActionMenu";
import { ListIcon as ListIconComponent } from "@/components/ListIcon";
import { useSaveListAsTemplate } from "@/hooks/useSaveListAsTemplate";

interface BottomNavItem {
  view: AppView;
  label: string;
  icon: React.ReactNode;
}

/**
 * 底部導覽 — 行動端 5 槽精簡版
 *
 * 設計決策（上市成熟度 Round 0 · Step 3）：
 * - 僅保留 5 槽「收集箱 / 今天 / 禪 / 日曆 / 更多」
 *   → 375px 手機寬度下每槽 >= 44px 熱區，零擁擠、零溢位
 * - 「全部任務」與「心流計時」下放到「更多」快捷區，
 *   降低首屏決策負載（ADHD 啟動障礙）
 * - 「未來 7 天」已合併至「今天」badge — 減少 nav 選項
 */
const NAV_ITEMS: BottomNavItem[] = [
  { view: "inbox", label: "收集箱", icon: <Inbox className="w-[21px] h-[21px]" /> },
  { view: "today", label: "今天", icon: <Sun className="w-[21px] h-[21px]" /> },
];

/** 「更多」快捷區項目（全部任務 / 心流計時 / 習慣 / 標籤 / 統計） */
const MORE_ITEMS: BottomNavItem[] = [
  { view: "all", label: "全部任務", icon: <Layers className="w-[20px] h-[20px]" /> },
  { view: "habits", label: "習慣", icon: <Flame className="w-[20px] h-[20px]" /> },
  { view: "tags", label: "標籤", icon: <Tag className="w-[20px] h-[20px]" /> },
  { view: "stats", label: "統計", icon: <BarChart3 className="w-[20px] h-[20px]" /> },
];

interface BottomNavigationProps {
  currentView: AppView;
  currentListId: string | null;
  lists: TaskList[];
  tasks: Task[];
  onNavigate: (view: AppView) => void;
  onSelectList: (listId: string) => void;
  onOpenSidebar: () => void;
  onOpenSettings: () => void;
  onOpenFlowTimer?: () => void;
  onEditList?: (list: TaskList) => void;
  onDeleteList?: (id: string) => void;
  onOpenShareModal?: (list: TaskList, tasks: Task[]) => void;
  todayCount?: number;
}

export function BottomNavigation({
  currentView, currentListId, lists, tasks, onNavigate, onSelectList,
  onOpenSidebar, onOpenSettings, onOpenFlowTimer, onEditList, onDeleteList,
  onOpenShareModal, todayCount = 0,
}: BottomNavigationProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  // 手機版清單 menu — 哪一個清單的「⋯」被按
  const [menuListId, setMenuListId] = useState<string | null>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const moreTriggerRef = useRef<HTMLButtonElement>(null);

  const handleTap = useCallback((view: AppView) => {
    haptic("selection");
    onNavigate(view);
  }, [onNavigate]);

  const handleMoreToggle = useCallback(() => {
    haptic("selection");
    setMoreOpen((v) => !v);
  }, []);

  const handleMoreItem = useCallback((view: AppView) => {
    haptic("selection");
    setMoreOpen(false);
    onNavigate(view);
  }, [onNavigate]);

  const handleFlowTimer = useCallback(() => {
    haptic("selection");
    setMoreOpen(false);
    onOpenFlowTimer?.();
  }, [onOpenFlowTimer]);

  const handleSettings = useCallback(() => {
    haptic("selection");
    setMoreOpen(false);
    onOpenSettings();
  }, [onOpenSettings]);

  const handleListMore = useCallback((listId: string) => {
    haptic("selection");
    setMenuListId((prev) => (prev === listId ? null : listId));
  }, []);

  const handleListMenuClose = useCallback(() => {
    setMenuListId(null);
  }, []);

  // Esc / 點擊 popover 外部 → 關閉「更多」
  useEffect(() => {
    if (!moreOpen) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (menuListId) {
          setMenuListId(null);
          return;
        }
        setMoreOpen(false);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      // 點在「更多」觸發鈕上時不做任何事 — 讓 onClick 自行切換（否則會先關再開，導致無法二次點擊關閉）
      if (moreTriggerRef.current?.contains(target)) return;
      if (moreRef.current && !moreRef.current.contains(target)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [moreOpen, menuListId]);

  // 「更多」為 active 的條件：快捷區內的任一視圖（全部任務 / 習慣 / 標籤 / 統計）
  const moreActive = MORE_ITEMS.some((i) => i.view === currentView);

  return (
    <>
      <nav className="bottom-nav" role="navigation" aria-label="主導覽">
        {NAV_ITEMS.map((item) => {
          const isActive = currentView === item.view;
          return (
            <button
              key={item.view}
              className={`bottom-nav-item relative ${isActive ? "active" : ""}`}
              onClick={() => handleTap(item.view)}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
            >
              <span className="relative">
                {item.icon}
                {item.view === "today" && todayCount > 0 && (
                  <span
                    className="absolute -top-1 -right-1 min-w-[7px] h-[7px] rounded-full"
                    style={{ background: "var(--status-danger)" }}
                    aria-hidden="true"
                  />
                )}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}

        {/* 禪模式 — 手機直接入口（一次只做一件事） */}
        <Link
          href="/"
          className="bottom-nav-item"
          onClick={() => haptic("selection")}
          aria-label="禪模式"
        >
          <Sparkles className="w-[21px] h-[21px]" />
          <span>禪</span>
        </Link>

        {/* 日曆 — 手機直接入口 */}
        <button
          className={`bottom-nav-item relative ${currentView === "calendar" ? "active" : ""}`}
          onClick={() => handleTap("calendar")}
          aria-label="日曆"
          aria-current={currentView === "calendar" ? "page" : undefined}
        >
          <CalendarDays className="w-[21px] h-[21px]" />
          <span>日曆</span>
        </button>

        {/* More */}
        <button
          ref={moreTriggerRef}
          className={`bottom-nav-item relative ${moreActive ? "active" : ""}`}
          onClick={handleMoreToggle}
          aria-label="更多"
          aria-expanded={moreOpen}
          aria-haspopup="menu"
        >
          <MoreHorizontal className="w-[21px] h-[21px]" aria-hidden="true" />
          <span>更多</span>
        </button>
      </nav>

      {/* More popover */}
      {moreOpen && (
        <MorePopover
          ref={moreRef}
          onItem={handleMoreItem}
          onFlowTimer={onOpenFlowTimer ? handleFlowTimer : undefined}
          onSettings={handleSettings}
          onSelectList={onSelectList}
          onOpenSidebar={onOpenSidebar}
          currentView={currentView}
          currentListId={currentListId}
          lists={lists}
          tasks={tasks}
          onEditList={onEditList}
          onDeleteList={onDeleteList}
          onOpenShareModal={onOpenShareModal}
          onListMore={handleListMore}
          menuListId={menuListId}
          onMenuClose={handleListMenuClose}
          onClose={() => setMoreOpen(false)}
          onCloseAll={() => { setMoreOpen(false); setMenuListId(null); }}
        />
      )}
    </>
  );
}

interface MorePopoverProps {
  onItem: (v: AppView) => void;
  onFlowTimer?: () => void;
  onSettings: () => void;
  onSelectList: (listId: string) => void;
  onOpenSidebar: () => void;
  currentView: AppView;
  currentListId: string | null;
  lists: TaskList[];
  tasks: Task[];
  onEditList?: (list: TaskList) => void;
  onDeleteList?: (id: string) => void;
  onOpenShareModal?: (list: TaskList, tasks: Task[]) => void;
  onListMore: (listId: string) => void;
  menuListId: string | null;
  onMenuClose: () => void;
  onClose: () => void;
  onCloseAll: () => void;
}

const MorePopover = React.forwardRef<HTMLDivElement, MorePopoverProps>(function MorePopover({
  onItem, onFlowTimer, onSettings, onSelectList, onOpenSidebar,
  currentView, currentListId, lists, tasks,
  onEditList, onDeleteList, onOpenShareModal,
  onListMore, menuListId, onMenuClose, onClose, onCloseAll,
}, ref) {
  const handleSaveAsTemplate = useSaveListAsTemplate(onCloseAll);
  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      window.location.href = "/login";
    } catch (err) {
      console.error(err);
    }
  };

  const menuTargetList = menuListId ? lists.find((l) => l.id === menuListId) ?? null : null;
  const listHasHandlers = true;

  return (
    <div
      ref={ref}
      className="fixed bottom-[calc(60px+env(safe-area-inset-bottom,0px))] right-3 z-50 rounded-2xl overflow-y-auto overflow-x-hidden max-h-[75vh]"
      style={{
        background: "var(--surface-elevated)",
        boxShadow: "var(--shadow-lg)",
        border: "1px solid var(--border)",
      }}
      role="menu"
      aria-label="更多選項"
    >
      {/* 快捷區 — 心流計時（禪模式已在底部第 3 槽，不重複列出） */}
      {onFlowTimer && (
        <>
          <button
            className="flex items-center gap-3 px-5 py-3.5 text-[14px] font-medium w-full text-left transition-colors hover:bg-[var(--surface-hover)] active:bg-[var(--surface-hover)]"
            style={{ color: "var(--brand)" }}
            onClick={onFlowTimer}
            role="menuitem"
          >
            <Timer className="w-[22px] h-[22px]" />
            心流計時
          </button>
          <div style={{ height: "1px", background: "var(--border)" }} />
        </>
      )}

      {/* 清單 section */}
      {lists.length > 0 && (
        <>
          <div className="px-4 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
            我的清單
          </div>
          {lists.map((list) => {
            const isActive = currentListId === list.id;
            const isMenuOpen = menuListId === list.id;
            return (
              <div
                key={list.id}
                className="flex flex-col"
                style={{
                  color: isActive ? "var(--brand)" : "var(--text-primary)",
                  background: isMenuOpen ? "var(--surface-hover)" : undefined,
                }}
              >
                <div className="flex items-center">
                  <button
                    className="flex-1 min-w-0 flex items-center gap-3 px-5 py-3 text-[14px] font-medium text-left transition-colors hover:bg-[var(--surface-hover)]"
                    onClick={() => { onSelectList(list.id); onClose(); }}
                    role="menuitem"
                  >
                    <span className="flex-shrink-0"><ListIconComponent icon={list.icon} className="w-4 h-4" /></span>
                    <span className="truncate">{list.name}</span>
                  </button>
                  {listHasHandlers && (
                    <button
                      type="button"
                      aria-label={`更多操作 ${list.name}`}
                      aria-expanded={isMenuOpen}
                      className="flex-shrink-0 mr-2 inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg transition-colors hover:bg-[var(--hover-bg)]"
                      style={{ color: "var(--text-tertiary)" }}
                      onClick={(e) => { e.stopPropagation(); onListMore(list.id); }}
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  )}
                </div>
                {/* Inline menu — 在該列下方展開(如 iOS inline action sheet) */}
                {isMenuOpen && menuTargetList && (
                  <div className="mx-3 mb-2">
                    <ListActionMenu
                      variant="inline"
                      open
                      onClose={onMenuClose}
                      list={menuTargetList}
                      tasksForShare={tasks.filter((t) => t.listId === menuTargetList.id)}
                      taskCount={tasks.filter((t) => t.listId === menuTargetList.id && !t.isArchived).length}
                      onEdit={onEditList ? (l) => { onEditList(l); onCloseAll(); } : undefined}
                      onShare={onOpenShareModal ? (l, listTasks) => { onOpenShareModal(l, listTasks); onCloseAll(); } : undefined}
                      onSaveAsTemplate={handleSaveAsTemplate}
                      onDelete={onDeleteList ? (l) => { onDeleteList(l.id); onCloseAll(); } : undefined}
                    />
                  </div>
                )}
              </div>
            );
          })}
          <div style={{ height: "1px", background: "var(--border)" }} />
        </>
      )}

      {/* 視圖快捷區 */}
      {MORE_ITEMS.map((item) => (
        <button
          key={item.view}
          className="flex items-center gap-3 px-5 py-3.5 text-[14px] font-medium w-full text-left transition-colors hover:bg-[var(--surface-hover)] active:bg-[var(--surface-hover)]"
          style={{ color: currentView === item.view ? "var(--brand)" : "var(--text-primary)" }}
          onClick={() => onItem(item.view)}
          role="menuitem"
        >
          {item.icon}
          {item.label}
        </button>
      ))}
      <div style={{ height: "1px", background: "var(--border)" }} />
      <button
        className="flex items-center gap-3 px-5 py-3.5 text-[14px] font-medium w-full text-left transition-colors hover:bg-[var(--surface-hover)]"
        style={{ color: "var(--text-secondary)" }}
        onClick={onSettings}
        role="menuitem"
      >
        <Settings className="w-[22px] h-[22px]" />
        設定
      </button>
      <div style={{ height: "1px", background: "var(--border)" }} />
      <button
        className="flex items-center gap-3 px-5 py-3.5 text-[14px] font-medium w-full text-left transition-colors hover:bg-[var(--hover-danger)]"
        style={{ color: "var(--status-danger)" }}
        onClick={handleSignOut}
        role="menuitem"
      >
        <LogOut className="w-[22px] h-[22px]" />
        登出
      </button>
    </div>
  );
});

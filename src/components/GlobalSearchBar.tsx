"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Command } from "cmdk";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Search, Inbox, Sun, CalendarDays, Tag, BarChart3, Settings, Flame,
} from "lucide-react";
import { useApp } from "@/lib/AppContext";
import type { AppView, Task } from "@/lib/types";
import { ListIcon } from "@/components/ListIcon";

interface GlobalSearchBarProps {
  className?: string;
  onSelectTask?: (id: string) => void;
  /** 切換到含此 task 的 view(e.g. "list")並設定 listId;可選 — 用於搜尋結果想順便跳清單時 */
  onNavigateToTask?: (task: Task) => void;
  /** 開啟設定面板（由父層注入，避免直接改變路由造成狀態打架） */
  onOpenSettings?: () => void;
}

const MAX_RESULTS = 12;

/**
 * GlobalSearchBar — 全站指令面板（Command Palette）
 *
 * 商業上市標準（Step 4）：
 * - 點擊搜尋列或按快捷鍵開啟；快捷鍵為 `/` 或 `Cmd/Ctrl + J`
 *   （刻意避開 `Cmd+K` — 已被 useQuickCaptureShortcut 佔用為「快速捕捉」）
 * - @radix-ui/react-dialog + cmdk：↑↓ 導覽 / Enter 執行 / Esc 關閉 皆為原生行為
 * - 即時搜尋個人任務 + 共用清單任務
 * - 快速切換視圖（收集箱 / 今天 / 日曆 / 習慣 / 標籤 / 統計 / 設定）
 * - 中文 IME `isComposing` 防護：組字期間 Enter 只「確認選字」，不誤觸發
 * - 空狀態引導 + 深淺主題 Token
 */

/** 快捷鍵提示（依平台顯示 ⌘ 或 Ctrl） */
function useModifierLabel() {
  const [label, setLabel] = useState("Ctrl");
  useEffect(() => {
    const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    setLabel(isMac ? "⌘" : "Ctrl");
  }, []);
  return label;
}

/** 指令面板可切換的視圖 */
const VIEW_COMMANDS: {
  view: AppView;
  label: string;
  keywords: string;
  icon: React.ReactNode;
}[] = [
  { view: "inbox", label: "收集箱", keywords: "inbox 收集 信箱", icon: <Inbox className="w-4 h-4" /> },
  { view: "today", label: "今天", keywords: "today 今天 今日", icon: <Sun className="w-4 h-4" /> },
  { view: "calendar", label: "日曆", keywords: "calendar 日曆 月曆", icon: <CalendarDays className="w-4 h-4" /> },
  { view: "habits", label: "習慣", keywords: "habits 習慣 打卡", icon: <Flame className="w-4 h-4" /> },
  { view: "tags", label: "標籤", keywords: "tags 標籤 tag", icon: <Tag className="w-4 h-4" /> },
  { view: "stats", label: "統計", keywords: "stats 統計 數據", icon: <BarChart3 className="w-4 h-4" /> },
];

export function GlobalSearchBar({ className = "", onSelectTask, onNavigateToTask, onOpenSettings }: GlobalSearchBarProps) {
  const { searchQuery, setSearchQuery, tasks, lists, sharedLists, setCurrentView } = useApp();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const modLabel = useModifierLabel();

  // 中文 IME 組字狀態 — 組字期間的 Enter 是「確認選字」而非「執行指令」
  const isComposingRef = useRef(false);

  // ── 快捷鍵：/ 或 Cmd/Ctrl + J（刻意避開 Cmd+K = 快速捕捉） ──────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      // 面板已開啟時，讓 cmdk 自行處理 Ctrl+J / Ctrl+K（下一項 / 上一項），
      // 避免與 cmdk 內建的 vim bindings 互相搶事件。
      if (open) return;

      const active = document.activeElement;
      const inField =
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        (active instanceof HTMLElement && active.isContentEditable);

      const isPaletteKey =
        (e.key === "j" || e.key === "J") &&
        (e.metaKey || e.ctrlKey) &&
        !e.altKey &&
        !e.shiftKey &&
        // 輸入框內不打斷打字（快速捕捉 input 為例外）
        (!inField ||
          (active instanceof HTMLElement &&
            active.getAttribute("aria-label")?.includes("快速捕捉") === true));
      const isSlash = e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey && !inField;

      if (isPaletteKey || isSlash) {
        e.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // 面板開啟 → 記住原本的全域搜尋字串（關閉時還原，不搶走使用者既有篩選）
  const prevQueryRef = useRef("");

  // 面板開關 → 開啟時快照、關閉時還原
  useEffect(() => {
    if (open) {
      prevQueryRef.current = searchQuery;
    } else {
      setQuery("");
      setSearchQuery(prevQueryRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // 面板開啟 → 把查詢同步進全域搜尋（讓目前 view 的就地過濾也生效）
  const handleQueryChange = (v: string) => {
    setQuery(v);
    setSearchQuery(v);
  };

  const listNameById = useMemo(
    () => new Map(lists.map((l) => [l.id, l])),
    [lists]
  );

  // 搜尋結果：個人任務 + 共用清單任務（不受當前 view 限制）
  const matchedTasks = useMemo<Task[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const matches = (t: Task) =>
      !t.isArchived &&
      (t.title.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q)) ||
        t.subTasks?.some((s) => s.title.toLowerCase().includes(q)));
    const personal = tasks.filter(matches);
    const shared = Object.values(sharedLists).flatMap((l) => l.tasks.filter(matches));
    return [...personal, ...shared].slice(0, MAX_RESULTS);
  }, [query, tasks, sharedLists]);

  const handleSelectTask = (task: Task) => {
    setOpen(false);
    if (onNavigateToTask) onNavigateToTask(task);
    else if (onSelectTask) onSelectTask(task.id);
  };

  const handleNavigate = (view: AppView) => {
    setOpen(false);
    setCurrentView(view);
  };

  const handleOpenSettings = () => {
    setOpen(false);
    if (onOpenSettings) {
      onOpenSettings();
    } else {
      window.location.href = "/settings";
    }
  };

  const trimmed = query.trim();

  return (
    <div ref={containerRef} className={`relative ${className}`}>
        {/* 觸發按鈕 */}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 w-full max-w-[280px] rounded-[var(--radius-md)] border px-3 py-2 text-left transition-colors hover:bg-[var(--hover-bg)] active:scale-[0.99]"
          style={{
            background: "var(--surface)",
            borderColor: "var(--border)",
            color: "var(--text-tertiary)",
          }}
          aria-label="開啟指令面板"
          aria-haspopup="dialog"
          aria-expanded={open}
        >
          <Search className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          <span className="flex-1 min-w-0 truncate text-[13px]">
            搜尋任務或切換視圖…
          </span>
        <kbd
          className="hidden sm:inline-flex items-center gap-0.5 flex-shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium font-mono tabular-nums"
          style={{
            background: "var(--surface-muted)",
            color: "var(--text-tertiary)",
            border: "1px solid var(--border)",
          }}
          aria-hidden="true"
        >
          {modLabel}J
        </kbd>
      </button>

      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay
            className="fixed inset-0 z-[130]"
            style={{
              background: "rgb(0 0 0 / 0.4)",
              backdropFilter: "blur(3px)",
              WebkitBackdropFilter: "blur(3px)",
            }}
          />
          <DialogPrimitive.Content
            className="fixed left-1/2 top-[12vh] z-[131] w-[calc(100vw-32px)] max-w-xl -translate-x-1/2 overflow-hidden rounded-[var(--radius-xl)] shadow-xl outline-none"
            style={{
              background: "var(--surface-elevated)",
              border: "1px solid var(--border)",
              boxShadow: "var(--shadow-xl)",
            }}
            aria-label="指令面板"
          >
            <DialogPrimitive.Title className="sr-only">指令面板</DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              搜尋任務或切換視圖
            </DialogPrimitive.Description>

            <Command
              shouldFilter
              loop
              className="flex flex-col max-h-[70vh]"
              onKeyDown={(e) => {
                // IME 組字期間的 Enter 是「確認選字」，不可被 cmdk 當成執行指令。
                // 只 stopPropagation（不 preventDefault），讓瀏覽器仍可正常完成選字。
                if (
                  e.key === "Enter" &&
                  (isComposingRef.current || e.nativeEvent.isComposing)
                ) {
                  e.stopPropagation();
                }
              }}
            >
              {/* 搜尋輸入 */}
              <div
                className="flex items-center gap-2.5 px-4 py-3 border-b"
                style={{ borderColor: "var(--border)" }}
              >
                <Search
                  className="w-4 h-4 flex-shrink-0"
                  style={{ color: "var(--text-tertiary)" }}
                  aria-hidden="true"
                />
                <Command.Input
                  value={query}
                  onValueChange={handleQueryChange}
                  onCompositionStart={() => { isComposingRef.current = true; }}
                  onCompositionEnd={() => { isComposingRef.current = false; }}
                  placeholder="搜尋任務、子任務、標籤，或輸入視圖名稱…"
                  aria-label="指令面板搜尋"
                  className="flex-1 bg-transparent outline-none text-[14px] placeholder:opacity-100"
                  style={{ color: "var(--text-primary)" }}
                />
                <kbd
                  className="flex-shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium font-mono tabular-nums"
                  style={{
                    background: "var(--surface-muted)",
                    color: "var(--text-tertiary)",
                    border: "1px solid var(--border)",
                  }}
                  aria-hidden="true"
                >
                  Esc
                </kbd>
              </div>

              <Command.List className="overflow-y-auto p-2" style={{ maxHeight: "52vh" }}>
                <Command.Empty>
                  <div className="px-4 py-10 text-center">
                    <p className="text-[13px] mb-1" style={{ color: "var(--text-secondary)" }}>
                      {trimmed ? `找不到「${trimmed}」` : "開始輸入以搜尋"}
                    </p>
                    <p className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
                      可以搜尋任務標題、描述、標籤，或輸入「今天」「標籤」切換視圖
                    </p>
                  </div>
                </Command.Empty>

                {/* 任務結果 */}
                {matchedTasks.length > 0 && (
                  <Command.Group
                    heading="任務"
                    className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--text-tertiary)]"
                  >
                    {matchedTasks.map((task) => {
                      const list = task.listId ? listNameById.get(task.listId) : null;
                      const sharedList = task.listId ? sharedLists[task.listId] : null;
                      const displayListName = sharedList ? sharedList.list.name : list?.name;
                      return (
                        <Command.Item
                          key={task.id}
                          value={`task:${task.id} ${task.title} ${task.tags.join(" ")}`}
                          keywords={[
                            task.title,
                            task.description ?? "",
                            ...task.tags,
                            ...(task.subTasks?.map((s) => s.title) ?? []),
                          ]}
                          onSelect={() => handleSelectTask(task)}
                          className="flex items-center gap-3 px-2 py-2.5 rounded-lg cursor-pointer data-[selected=true]:bg-[var(--surface-hover)]"
                        >
                          {list?.icon ? (
                            <span className="flex-shrink-0">
                              <ListIcon icon={list.icon} className="w-4 h-4" />
                            </span>
                          ) : null}
                          <span className="flex-1 min-w-0">
                            <span
                              className="block text-[13px] truncate"
                              style={{
                                color: "var(--text-primary)",
                                textDecoration: task.status === "done" ? "line-through" : "none",
                                opacity: task.status === "done" ? 0.6 : 1,
                              }}
                            >
                              {task.title}
                            </span>
                            {(displayListName || task.dueDate) && (
                              <span
                                className="block text-[11px] truncate"
                                style={{ color: "var(--text-tertiary)" }}
                              >
                                {sharedList ? `🔗 ${displayListName}` : displayListName}
                                {task.dueDate ? ` · ${task.dueDate}` : ""}
                              </span>
                            )}
                          </span>
                        </Command.Item>
                      );
                    })}
                  </Command.Group>
                )}

                {/* 視圖切換 */}
                <Command.Group
                  heading="切換視圖"
                  className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--text-tertiary)]"
                >
                  {VIEW_COMMANDS.map((cmd) => (
                    <Command.Item
                      key={cmd.view}
                      value={`view:${cmd.view} ${cmd.label} ${cmd.keywords}`}
                      onSelect={() => handleNavigate(cmd.view)}
                      className="flex items-center gap-3 px-2 py-2.5 rounded-lg cursor-pointer data-[selected=true]:bg-[var(--surface-hover)]"
                    >
                      <span
                        className="flex-shrink-0 flex items-center justify-center w-7 h-7 rounded-lg"
                        style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
                        aria-hidden="true"
                      >
                        {cmd.icon}
                      </span>
                      <span
                        className="flex-1 min-w-0 text-[13px]"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {cmd.label}
                      </span>
                    </Command.Item>
                  ))}
                  <Command.Item
                    value="view:settings 設定 setting preferences"
                    onSelect={handleOpenSettings}
                    className="flex items-center gap-3 px-2 py-2.5 rounded-lg cursor-pointer data-[selected=true]:bg-[var(--surface-hover)]"
                  >
                    <span
                      className="flex-shrink-0 flex items-center justify-center w-7 h-7 rounded-lg"
                      style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
                      aria-hidden="true"
                    >
                      <Settings className="w-4 h-4" />
                    </span>
                    <span className="flex-1 min-w-0 text-[13px]" style={{ color: "var(--text-primary)" }}>
                      設定
                    </span>
                  </Command.Item>
                </Command.Group>
              </Command.List>

              {/* 底部提示 */}
              <div
                className="flex items-center gap-4 px-4 py-2 text-[11px] border-t"
                style={{ borderColor: "var(--border)", color: "var(--text-tertiary)" }}
              >
                <span>↑↓ 導覽</span>
                <span>Enter 執行</span>
                <span>Esc 關閉</span>
              </div>
            </Command>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}

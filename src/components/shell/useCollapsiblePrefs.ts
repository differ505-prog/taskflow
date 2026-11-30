"use client";

import { useCallback, useEffect, useState } from "react";

export interface UseCollapsiblePrefs {
  completedExpanded: boolean;
  setCompletedExpanded: (v: boolean) => void;
  toggleCompletedExpanded: () => void;
  overdueExpanded: boolean;
  setOverdueExpanded: (v: boolean) => void;
  toggleOverdueExpanded: () => void;
  inboxScheduledExpanded: boolean;
  setInboxScheduledExpanded: (v: boolean) => void;
  toggleInboxScheduledExpanded: () => void;
}

/**
 * useCollapsiblePrefs — 折疊區展開狀態偏好（localStorage 持久化）
 *
 * - completed：L6.5「已完成任務」預設折疊（安全預設），偏好持久化
 * - overdue：T2「已過期任務」預設展開（提醒使用者債務），偏好持久化
 * - inboxScheduled：收集箱「已排好日期」預設展開，偏好持久化
 */
export function useCollapsiblePrefs(): UseCollapsiblePrefs {
  // L6.5「已完成任務預設折疊」：展開狀態持久化到 localStorage
  // SSR/CSR 一致性:預設 true（折疊 = 安全預設）,mount 後從 localStorage 同步
  const [completedExpanded, setCompletedExpanded] = useState(true);
  useEffect(() => {
    try {
      const stored = localStorage.getItem("completed-collapsed");
      if (stored === "false") setCompletedExpanded(true);
      else setCompletedExpanded(false);
    } catch {
      /* 維持預設 */
    }
  }, []);
  const toggleCompletedExpanded = useCallback(() => {
    setCompletedExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("completed-collapsed", String(!next));
      } catch {}
      return next;
    });
  }, []);

  // T2「已過期任務」折疊區：預設展開（提醒使用者債務），可折疊,偏好持久化
  const [overdueExpanded, setOverdueExpanded] = useState(true);
  useEffect(() => {
    try {
      const stored = localStorage.getItem("overdue-collapsed");
      if (stored === "true") setOverdueExpanded(false);
    } catch {
      /* 維持預設 */
    }
  }, []);
  const toggleOverdueExpanded = useCallback(() => {
    setOverdueExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("overdue-collapsed", String(!next));
      } catch {}
      return next;
    });
  }, []);

  // 個人收集箱「已排好日期」折疊區偏好（預設展開，localStorage 持久化）
  const [inboxScheduledExpanded, setInboxScheduledExpanded] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    try {
      return localStorage.getItem("inbox-scheduled-collapsed") !== "true";
    } catch {
      return true;
    }
  });
  const toggleInboxScheduledExpanded = useCallback(() => {
    setInboxScheduledExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("inbox-scheduled-collapsed", String(!next));
      } catch {}
      return next;
    });
  }, []);

  return {
    completedExpanded,
    setCompletedExpanded,
    toggleCompletedExpanded,
    overdueExpanded,
    setOverdueExpanded,
    toggleOverdueExpanded,
    inboxScheduledExpanded,
    setInboxScheduledExpanded,
    toggleInboxScheduledExpanded,
  };
}

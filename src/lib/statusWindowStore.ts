"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * 全域狀態窗 Store（原生 useSyncExternalStore 實作）
 *
 * 設計給「任務完成 / 升級 / 解鎖成就」這類 RPG 遊戲感事件使用。
 * 任何頁面呼叫 useStatusWindow().window(payload) 都會在 StatusWindow 元件觸發顯示。
 *
 * 自動消散時間: 2.5s（規格要求）
 * 無遮罩、無需點擊關閉（規格要求）
 *
 * 2026-11：改以 React 原生 `useSyncExternalStore` 取代 zustand，
 * 移除單檔依賴同時保持 `useStatusWindowStore(selector)` 呼叫介面完全相容。
 */

export type StatusWindowPayload = {
  /** 顯示在狀態窗主標題 */
  title?: string;
  /** 副標題/說明,例如 "任務已完成。經驗值 +100" */
  message: string;
  /** 經驗值變化(可選) */
  xpDelta?: number;
  /** 等級變化(可選) */
  levelUpTo?: number;
  /** 圖示 emoji 或字符(可選) */
  icon?: string;
};

type StatusWindowState = {
  payload: StatusWindowPayload | null;
  /** 顯示狀態窗 (內部定時自動 dismiss) */
  show: (payload: StatusWindowPayload) => void;
  /** 主動關閉(極少用,規格要求自動消失) */
  dismiss: () => void;
};

// ─── 模組級狀態 + 訂閱者集合 ────────────────────────────────
let currentState: StatusWindowState = {
  payload: null,
  show: (payload) => setState({ ...currentState, payload }),
  dismiss: () => setState({ ...currentState, payload: null }),
};

const listeners = new Set<() => void>();

function setState(next: StatusWindowState) {
  currentState = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): StatusWindowState {
  return currentState;
}

/**
 * useStatusWindowStore — 支援 selector 的狀態訂閱 hook。
 *
 * selector 需回傳**穩定參考**的純量或物件；本 store 的狀態物件僅在
 * 變更時被替換，因此 selector 直接比對即可（淺比較語意同 zustand v5）。
 */
export function useStatusWindowStore<T>(
  selector: (state: StatusWindowState) => T
): T {
  const getSelection = useCallback(
    () => selector(getSnapshot()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selector]
  );

  return useSyncExternalStore(subscribe, getSelection, getSelection);
}

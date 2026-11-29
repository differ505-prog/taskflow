/// <reference lib="webworker" />
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { Serwist } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

/**
 * sw.ts — Serwist 現代 PWA Service Worker
 *
 * ⚠️ Safari 護欄（不可移除，見原 public/sw.js 註解）：
 * - `clientsClaim: false` — 移除 self.clients.claim()，避免 Safari 在 OAuth
 *   重新導向時網路請求卡死（Safari 已知 Bug）。
 * - `runtimeCaching: []` — 全面禁用 SW 端 fetch 攔截，絕對不碰 Next.js App Router
 *   的 RSC / HTML 導航請求，避免導航失效或死鎖。
 * - `navigationPreload: false` — 同上，禁用導航預載以免與 RSC 請求競爭。
 */

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: false,
  navigationPreload: false,
  runtimeCaching: [],
  fallbacks: {
    entries: [],
  },
});

serwist.addEventListeners();

// ─── Push Notifications ────────────────────────────────────────────
// 原封不動移植自 public/sw.js（第 81–126 行）
self.addEventListener("push", (event) => {
  if (!event.data) return;
  let data: {
    title?: string;
    body?: string;
    tag?: string;
    url?: string;
    actions?: unknown[];
  };
  try {
    data = event.data.json();
  } catch {
    return;
  }
  const title = data.title || "TaskFlow";
  // 注意：DOM lib 的 NotificationOptions 不含 `actions`（非標準擴充），
  // 這裡以自訂型別承接，避免 tsc 報錯但仍保留推播行為。
  const options: NotificationOptions & { actions?: { action: string; title: string }[] } = {
    body: data.body,
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: data.tag || "taskflow-notification",
    data: data.url ? { url: data.url } : undefined,
    actions: (data.actions ?? []) as { action: string; title: string }[],
  };
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        // 檢查是否有任何視窗處於可見狀態（前景）
        const isFocused = clientList.some((client) => client.visibilityState === "visible");

        if (isFocused) {
          // App 在前景：發送廣播讓網頁顯示內置 Toast，不要跳系統通知
          clientList.forEach((client) => {
            client.postMessage({
              type: "PUSH_RECEIVED",
              title,
              body: data.body,
            });
          });
        } else {
          // App 在背景或未開啟：顯示系統橫幅通知
          return self.registration.showNotification(title, options);
        }
      })
  );
});

// ─── Notification Click ─────────────────────────────────────────────
// 原封不動移植自 public/sw.js（第 129–146 行）
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data as { url?: string } | undefined)?.url || "/";
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url === url && "focus" in client) {
            return client.focus();
          }
        }
        return self.clients.openWindow(url);
      })
  );
});

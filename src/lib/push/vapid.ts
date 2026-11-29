/**
 * VAPID 公鑰常數 — 用於瀏覽器端 pushManager.subscribe()
 *
 * 🔑 私鑰配對從 npx web-push generate-vapid-keys 產生
 * 公鑰：safe to expose via NEXT_PUBLIC_ 前綴（瀏覽器必須看得到）
 * 私鑰：僅 server-side 用（推播時帶入 Authorization header）
 *
 * ⚠️ 重要：公鑰改了 = 所有裝置訂閱失效，必須重新訂閱一次
 *
 * 生成指令（未來如需 rotate）：
 *   npx web-push generate-vapid-keys
 * 然後：
 *   1. 把新公鑰填到這裡
 *   2. 把新私鑰填到 Vercel env: VAPID_PRIVATE_KEY
 *   3. push 一個 commit 觸發 SW 重載
 */

export const VAPID_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
  "BFpAZV-c30SRLOCRcOFnpLzIIqySuvV5t2DHd8GVLDAarj3sTQRBM93aZbkgv1f6EOZoPPoPMGm5v5Tc66Rh5qU";

/**
 * 把 base64url VAPID 公鑰轉成 Uint8Array（pushManager.subscribe 需要的格式）
 */
export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/** 比對既有訂閱的 applicationServerKey 是否與目前 VAPID 公鑰一致（輪換公鑰後自動換發） */
function isSameApplicationServerKey(
  existingKey: ArrayBuffer | null | undefined,
  expectedKey: Uint8Array,
): boolean {
  if (!existingKey) return true; // 無法讀取時維持向後相容
  const existingBytes = new Uint8Array(existingKey);
  if (existingBytes.length !== expectedKey.length) return false;
  for (let i = 0; i < expectedKey.length; i += 1) {
    if (existingBytes[i] !== expectedKey[i]) return false;
  }
  return true;
}

/**
 * 訂閱瀏覽器推播，回傳 PushSubscription 或 null（未授權 / 不支援）
 *
 * 用法：
 *   const sub = await subscribeToPush();
 *   if (sub) await fetch('/api/push/subscribe', { method: 'POST', body: JSON.stringify(sub) });
 */
export async function subscribeToPush(): Promise<PushSubscription | null> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    console.warn("[push] Service Worker / PushManager not supported");
    return null;
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    console.info("[push] Notification permission:", permission);
    return null;
  }

  console.log("[push] Step A: awaiting serviceWorker.ready...");
  const registration = await navigator.serviceWorker.ready;
  console.log("[push] Step B: SW ready, scope =", registration.scope);
  console.log("[push] Step C: checking existing subscription...");
  let subscription = await registration.pushManager.getSubscription();
  const expectedAppKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);

  if (subscription && !isSameApplicationServerKey(subscription.options?.applicationServerKey, expectedAppKey)) {
    console.info("[push] Step C2: VAPID key rotated, unsubscribing stale subscription...");
    await subscription.unsubscribe().catch(() => false);
    subscription = null;
  }

  if (!subscription) {
    console.log("[push] Step D: no existing subscription, calling pushManager.subscribe()...");
    try {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: expectedAppKey as BufferSource,
      });
      console.log("[push] Step E: subscribe() SUCCESS, endpoint =", subscription.endpoint.substring(0, 60) + "...");
    } catch (e) {
      console.error("[push] Step E: subscribe() THREW:", e);
      console.error("[push]   - error name:", (e as Error)?.name);
      console.error("[push]   - error message:", (e as Error)?.message);
      console.error("[push]   - error stack:", (e as Error)?.stack);
      console.error("[push]   - 已知 iOS PWA 訂閱失敗可能原因:");
      console.error("[push]     (1) NotAllowedError: userVisibleOnly 未滿足 或 Permission 還沒完全生效");
      console.error("[push]     (2) InvalidStateError: SW 還沒 activate");
      console.error("[push]     (3) AbortError: iOS PWA 對 Web Push 暫時性拒絕(已知 iOS 17-18 行為)");
      console.error("[push]     (4) NotSupportedError: VAPID key 解析失敗");
      throw e;
    }
  } else {
    console.log("[push] Step D: existing subscription found, endpoint =", subscription.endpoint.substring(0, 60) + "...");
  }

  return subscription;
}

/**
 * 取消訂閱（使用者從設定頁關閉推播時呼叫）
 */
export async function unsubscribeFromPush(): Promise<boolean> {
  if (!("serviceWorker" in navigator)) return false;
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return true;
  return subscription.unsubscribe();
}

/**
 * 查詢目前推播訂閱狀態（給設定頁 UI 用）
 */
export async function getPushSubscriptionStatus(): Promise<{
  supported: boolean;
  permission: NotificationPermission | "unsupported";
  subscribed: boolean;
}> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    return { supported: false, permission: "unsupported", subscribed: false };
  }
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  return {
    supported: true,
    permission: Notification.permission,
    subscribed: !!subscription,
  };
}
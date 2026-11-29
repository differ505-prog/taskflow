/**
 * 推播權限與平台提示文案（SSOT）
 *
 * 避免在桌面版 Chrome / Edge / Firefox 或 Android 錯誤顯示「iOS Safari 加入主畫面」提示。
 */

export interface PushHintInput {
  permission: NotificationPermission | "default";
  isPwa: boolean;
  supported: boolean;
  userAgent: string;
}

/** 判斷是否為 iOS（iPhone / iPad / iPod）的 Safari 瀏覽器或主畫面 WebApp */
export function isIOSSafariBrowser(userAgent: string): boolean {
  if (!/iPhone|iPad|iPod/i.test(userAgent)) return false;
  // 排除 iOS 上的 Chrome / Firefox / Edge / Opera（各自有獨立殼）
  return !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(userAgent);
}

/** 取得當使用者點「開啟通知」或權限被拒時，對應當前平台的引導提示 */
export function getPushPermissionHint({
  permission,
  isPwa,
  supported,
  userAgent,
}: PushHintInput): string {
  const iosSafari = isIOSSafariBrowser(userAgent);

  if (!supported) {
    return iosSafari && !isPwa
      ? "Safari 分頁不支援推播，請將網站加入主畫面後再開啟通知"
      : "此瀏覽器或目前視窗不支援系統推播";
  }

  if (permission === "denied") {
    return iosSafari
      ? "瀏覽器已封鎖通知，請到 iOS 設定 → Safari → 進階 → 網站資料 → 刪除此網站後再重試"
      : "瀏覽器已封鎖通知，請點擊網址列左側設定圖示將「通知」改為允許後再試";
  }

  if (iosSafari) {
    return isPwa
      ? "瀏覽器已靜默拒絕，請檢查 iOS 設定 → Safari → 進階 → 網站資料"
      : "Safari 分頁不支援推播，請將網站加入主畫面後再開啟通知";
  }

  return "未取得通知權限，請在瀏覽器彈窗或網址列左側設定中允許「通知」";
}

/** 已拒絕狀態（常駐在設定列下方）的平台對應引導文案 */
export function getPushDeniedCaption(userAgent: string): string {
  return isIOSSafariBrowser(userAgent)
    ? "設定 → Safari → 進階 → 網站資料 → 刪除此網站後重試"
    : "點擊網址列左側設定圖示允許「通知」後重新整理";
}

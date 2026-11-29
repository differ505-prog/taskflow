import { describe, expect, it } from "vitest";
import {
  getPushDeniedCaption,
  getPushPermissionHint,
  isIOSSafariBrowser,
} from "@/lib/push/pushHints";

const DESKTOP_CHROME_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const IOS_SAFARI_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const IOS_CHROME_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1";

describe("pushHints 平台推播引導文案", () => {
  it("正確區分 iOS Safari 與桌面 Chrome / iOS Chrome", () => {
    expect(isIOSSafariBrowser(DESKTOP_CHROME_UA)).toBe(false);
    expect(isIOSSafariBrowser(IOS_CHROME_UA)).toBe(false);
    expect(isIOSSafariBrowser(IOS_SAFARI_UA)).toBe(true);
  });

  it("桌面版 Chrome 忽略權限彈窗時，不顯示 Safari 分頁加入主畫面提示", () => {
    const hint = getPushPermissionHint({
      permission: "default",
      isPwa: false,
      supported: true,
      userAgent: DESKTOP_CHROME_UA,
    });
    expect(hint).not.toContain("Safari");
    expect(hint).not.toContain("主畫");
    expect(hint).toContain("網址列左側設定");
  });

  it("桌面版 Chrome 已封鎖通知時，引導從網址列左側允許通知", () => {
    const hint = getPushPermissionHint({
      permission: "denied",
      isPwa: false,
      supported: true,
      userAgent: DESKTOP_CHROME_UA,
    });
    expect(hint).not.toContain("iOS");
    expect(hint).toContain("網址列左側設定");

    const caption = getPushDeniedCaption(DESKTOP_CHROME_UA);
    expect(caption).not.toContain("Safari");
    expect(caption).toContain("網址列左側設定");
  });

  it("iOS Safari 一般分頁才顯示加入主畫面提示（無錯字）", () => {
    const hint = getPushPermissionHint({
      permission: "default",
      isPwa: false,
      supported: true,
      userAgent: IOS_SAFARI_UA,
    });
    expect(hint).toContain("Safari 分頁不支援推播");
    expect(hint).toContain("加入主畫面");
    expect(hint).not.toContain("主畫後");
  });

  it("iOS Safari PWA 靜默拒絕時顯示 iOS 設定引導", () => {
    const hint = getPushPermissionHint({
      permission: "default",
      isPwa: true,
      supported: true,
      userAgent: IOS_SAFARI_UA,
    });
    expect(hint).toContain("iOS 設定 → Safari");
  });
});

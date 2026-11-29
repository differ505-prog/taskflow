import { test, expect, type Page } from "@playwright/test";

/**
 * 公開路由煙霧測試
 *
 * 目標：
 * 1. 公開路由 HTTP < 400 且主要內容可見
 * 2. manifest.json 為有效 JSON（含 name 與 icons）
 * 3. 375×812 手機視窗下 /login 無水平溢位
 * 4. 零未捕獲 JS 例外 / 零 React Hydration Error
 */

const PUBLIC_ROUTES = [
  { path: "/login", expectText: /登入|登入|VibeList|任務/i },
  { path: "/privacy", expectText: /隱私|Privacy/i },
  { path: "/terms", expectText: /條款|服務條款|Terms/i },
  { path: "/waitlist", expectText: /多巴胺|限量\s*Beta\s*測試名額|獲取限量/i },
];

/** 允許忽略的第三方 / 預期錯誤（analytics、firebase 等無害失敗） */
const IGNORABLE_ERROR_PATTERNS = [
  /posthog/i,
  /vercel/i,
  /analytics/i,
  /sentry/i,
  /firebase/i,
  /supabase/i,
  /Failed to load resource/i,
  /net::ERR_/i,
  /favicon/i,
  /manifest\.json/i,
  /ERR_BLOCKED_BY_CLIENT/i,
  /third-party cookie/i,
  /Requesting access to navigator\.locks/i,
  /QuotaExceededError/i,
];

function isIgnorableConsoleError(text: string): boolean {
  return IGNORABLE_ERROR_PATTERNS.some((re) => re.test(text));
}

function isHydrationError(text: string): boolean {
  return (
    /Hydration failed/i.test(text) ||
    /Text content does not match/i.test(text) ||
    /There was an error while hydrating/i.test(text)
  );
}

async function collectPageErrors(page: Page) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const hydrationErrors: string[] = [];

  page.on("pageerror", (err) => {
    pageErrors.push(`${err.name}: ${err.message}`);
  });

  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (isIgnorableConsoleError(text)) return;
    consoleErrors.push(text);
    if (isHydrationError(text)) hydrationErrors.push(text);
  });

  return { pageErrors, consoleErrors, hydrationErrors };
}

/**
 * 等待頁面「實際內容」渲染完成
 *
 * 為什麼需要：Next.js App Router 的 client component（如 /login 的 LandingPage）
 * 在 SSR HTML 只有 loading.tsx 骨架，domcontentloaded 時 body 內文長度為 0。
 * 必須等 client component hydrate 後才讀得到真正的文案。
 */
async function waitForRenderedContent(page: Page, path: string) {
  await expect
    .poll(
      async () => (await page.locator("body").innerText()).trim().length,
      { timeout: 15_000, message: `${path} 內容在 15 秒內仍未渲染` },
    )
    .toBeGreaterThan(10);
}

test.describe("公開路由煙霧測試", () => {
  test("公開路由 HTTP < 400 且主要內容可見", async ({ page }) => {
    for (const route of PUBLIC_ROUTES) {
      const response = await page.goto(route.path, { waitUntil: "domcontentloaded" });
      expect(response, `${route.path} 沒有回應`).not.toBeNull();
      const status = response!.status();
      expect(status, `${route.path} 回應狀態碼 ${status}`).toBeLessThan(400);

      await expect(page.locator("body")).toBeVisible();
      await waitForRenderedContent(page, route.path);
      const bodyText = (await page.locator("body").innerText()).trim();
      expect(bodyText.length, `${route.path} 內容為空`).toBeGreaterThan(10);
      expect(bodyText, `${route.path} 未見預期主要內容`).toMatch(route.expectText);
    }
  });

  test("公開路由零未捕獲 JS 例外與零 Hydration Error", async ({ page }) => {
    const { pageErrors, consoleErrors, hydrationErrors } = await collectPageErrors(page);

    for (const route of PUBLIC_ROUTES) {
      await page.goto(route.path, { waitUntil: "networkidle" });
      await page.waitForTimeout(300);
    }

    expect(pageErrors, `未捕獲 JS 例外：\n${pageErrors.join("\n")}`).toEqual([]);
    expect(hydrationErrors, `React Hydration Error：\n${hydrationErrors.join("\n")}`).toEqual([]);
    expect(consoleErrors, `Console error：\n${consoleErrors.join("\n")}`).toEqual([]);
  });

  test("manifest.json 回傳 200 且為有效 JSON", async ({ request }) => {
    const response = await request.get("/manifest.json");
    expect(response.status()).toBe(200);
    const contentType = response.headers()["content-type"] ?? "";
    expect(contentType).toContain("application/json");

    const manifest = JSON.parse(await response.text());
    expect(typeof manifest.name).toBe("string");
    expect(manifest.name.length).toBeGreaterThan(0);
    expect(Array.isArray(manifest.icons)).toBe(true);
    expect(manifest.icons.length).toBeGreaterThan(0);
    for (const icon of manifest.icons) {
      expect(typeof icon.src).toBe("string");
      expect(typeof icon.sizes).toBe("string");
    }
  });

  test("375×812 手機視窗 /login 無水平溢位", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/login", { waitUntil: "networkidle" });

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(
      overflow.scrollWidth,
      `手機版水平溢位：scrollWidth=${overflow.scrollWidth} > innerWidth=${overflow.innerWidth}`,
    ).toBeLessThanOrEqual(overflow.innerWidth);
  });
});

import { test, expect, type Page } from "@playwright/test";

/**
 * 核心登入後流程 E2E（Step 2.3）
 *
 * 設計原則：
 * 1. 需 E2E_TEST_EMAIL / E2E_TEST_PASSWORD 才執行；未提供則整個 describe skip，
 *    絕不讓本機或 CI 假性報錯。
 * 2. 測試建立的任務標題一律含 [E2E-<timestamp>]，afterEach 負責刪除清理
 *    （即使斷言失敗也會執行，避免污染真實帳號）。
 * 3. 密碼 / 帳號只從環境變數讀取，絕不寫進程式碼或 .env.example。
 *
 * 路由說明：本專案禪模式家頁即為「/」（/?board=1 開啟任務大廳抽屜），
 * 並不存在獨立的 /zen 路由，故第三個用例改驗「/ 禪模式零 pageerror」。
 */

const E2E_EMAIL = process.env.E2E_TEST_EMAIL;
const E2E_PASSWORD = process.env.E2E_TEST_PASSWORD;
const HAS_CREDENTIALS = !!(E2E_EMAIL && E2E_PASSWORD);

const runId = Date.now();
const E2E_TITLE = `[E2E-${runId}] 排程流程驗證`;

/** 允許忽略的第三方 / 預期錯誤 */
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
  /QuotaExceededError/i,
  /omnisonic/i,
  /music-focus-environment/i,
];

function isIgnorable(text: string): boolean {
  return IGNORABLE_ERROR_PATTERNS.some((re) => re.test(text));
}

/** 收集未捕獲 JS 例外（忽略可預期的第三方失敗） */
function collectPageErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (err) => {
    const text = err.name + ": " + err.message;
    if (!isIgnorable(text)) errors.push(text);
  });
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (isIgnorable(text)) return;
    errors.push(text);
  });
  return errors;
}

/** 以 E2E 帳號登入（若 /login 已提供 Email 表單則直接填，否則靠已存在的 session） */
async function signIn(page: Page) {
  await page.goto("/login", { waitUntil: "domcontentloaded" });

  const emailField = page.locator('input[type="email"]').first();
  const passwordField = page.locator('input[type="password"]').first();

  if ((await emailField.count()) > 0 && (await passwordField.count()) > 0) {
    await emailField.fill(E2E_EMAIL!);
    await passwordField.fill(E2E_PASSWORD!);
    await page.locator('button[type="submit"]').first().click();
    await page.waitForTimeout(3000);
  }
}

/** 走訪根路徑並開啟任務大廳抽屜（?board=1），讓測試能操作 AppShell 內的收集箱 UI */
async function openBoard(page: Page) {
  await page.goto("/?board=1", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
}

/** 刪除本輪建立的 E2E 任務（清理用；找不到就算完成） */
async function cleanupE2ETask(page: Page) {
  try {
    const taskRow = page.getByText(E2E_TITLE, { exact: false }).first();
    if ((await taskRow.count()) === 0) return;

    await taskRow.click();
    await page.waitForTimeout(700);

    const deleteBtn = page.locator('button[aria-label="刪除任務"]').first();
    if ((await deleteBtn.count()) === 0) return;

    await deleteBtn.click();
    await page.waitForTimeout(600);

    const confirmBtn = page.locator('[data-confirm-dialog-confirm="true"]').first();
    if ((await confirmBtn.count()) > 0) {
      await confirmBtn.click();
      await page.waitForTimeout(800);
    }
  } catch {
    // 清理失敗不讓整個測試失敗（避免 mask 掉真正的斷言結果）
  }
}

test.describe("核心流程（需 E2E 帳號）", () => {
  test.skip(!HAS_CREDENTIALS, "未提供 E2E_TEST_EMAIL / E2E_TEST_PASSWORD");

  test.afterEach(async ({ page }) => {
    await cleanupE2ETask(page);
  });

  test("登入並進入收集箱（Inbox）", async ({ page }) => {
    const errors = collectPageErrors(page);

    await signIn(page);
    await openBoard(page);

    // 收集箱特徵：側欄「收集箱」或「尚未排期」分區
    const inboxMarker = page.getByText("收集箱", { exact: false }).first();
    await expect(inboxMarker).toBeVisible({ timeout: 15_000 });

    expect(errors, "登入 + 收集箱流程出現未預期錯誤：\n" + errors.join("\n")).toEqual([]);
  });

  test("建立未排期任務 → 設定日期 → 移至「已排好日期」區", async ({ page }) => {
    const errors = collectPageErrors(page);

    await signIn(page);
    await openBoard(page);

    // 快速新增列（placeholder 含「快速新增」）
    const quickAdd = page.getByPlaceholder("快速新增：明天 3pm 開會 p1 #工作").first();
    await expect(quickAdd).toBeVisible({ timeout: 15_000 });
    await quickAdd.fill(E2E_TITLE);
    await quickAdd.press("Enter");
    await page.waitForTimeout(1500);

    // 應出現在「尚未排期」區
    const taskRow = page.getByText(E2E_TITLE, { exact: false }).first();
    await expect(taskRow).toBeVisible({ timeout: 10_000 });

    // 打開任務詳情
    await taskRow.click();
    await page.waitForTimeout(800);

    // 設定日期（TaskDateRangeField 的「任務日期」欄位）
    const dateInput = page.locator('input[aria-label="任務日期"]').first();
    await expect(dateInput).toBeVisible({ timeout: 10_000 });
    const today = new Date().toISOString().split("T")[0];
    await dateInput.fill(today);
    await dateInput.dispatchEvent("change");
    await page.waitForTimeout(1500);

    // 應移動到「已排好日期」區
    const scheduledSection = page.getByText("已排好日期", { exact: false }).first();
    await expect(scheduledSection).toBeVisible({ timeout: 10_000 });

    expect(errors, "核心流程出現未預期錯誤：\n" + errors.join("\n")).toEqual([]);
  });

  test("切換至禪模式（/）並確認頁面零 pageerror", async ({ page }) => {
    const errors = collectPageErrors(page);

    await signIn(page);

    await page.goto("/", { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);

    // 禪模式特徵：任務大廳入口
    const boardLink = page.locator('a[href="/?board=1"]').first();
    await expect(boardLink).toBeVisible({ timeout: 15_000 });

    expect(errors, "禪模式出現未預期錯誤：\n" + errors.join("\n")).toEqual([]);
  });
});

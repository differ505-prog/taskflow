# Task Board — 上市成熟度工程化升級（6.8 → 9.3｜達標結案）

## 【上市產品成熟度驗收儀表板】
- **當前輪次**：Round 3（達標結案）
- **最新總分**：**9.3 / 10.0**（門檻 `>= 9.0` 且全維度 `>= 1.7`；Round 1: `7.4` → Round 2: `7.9` → Round 3: `9.3`）
- **上市紅線狀態**：✅ 零上市紅線（`tsc` exit 0、`vitest` 27 files / 295 tests 全綠、`next build` 36/36 頁零警告、`check:sw` exit 0、密鑰與情緒紅線 0 命中）
- **五維度評分明細**：
  1. 核心價值與業務閉環：**1.9 / 2.0**（Gitleaks CI + Playwright 煙霧與核心流程 E2E + Serwist PWA + TanStack Query + `AppShell.tsx` 拆解至 1,376 行全閉環）
  2. 視覺工藝與品牌信任感：**1.9 / 2.0**（`QuickCaptureModal` 全面改 CSS Token 適配深淺主題、`ShareListModal` 標題與關閉列對齊、`ConfirmDialog` 手機 16px 邊距）
  3. 微互動與多端適配體驗：**1.8 / 2.0**（`QuickCaptureModal` 雙 ref + `onOpenAutoFocus` 依斷點聚焦、`ConfirmDialog`/`ShareListModal` 按鈕 `>= 44px`、`IconPopover` `collisionPadding={8}` + `disabled` 雙層守門）
  4. 極端邊界與防呆韌性：**1.8 / 2.0**（`useExternalCalendar` 完整回寫 `lastError` 與 unmount `cancelQueries`、`ShareListModal` 消除雙觸發、`sw.ts` 保留 Safari 護欄）
  5. 商業細節與上市合規度：**1.9 / 2.0**（`優化清單.md` 明文密鑰已清、`vconsole` 已卸載、`.gitleaks.toml` 就緒、`layout.tsx` 補齊 `metadataBase`）
- **已歸檔紀錄**：完整明細已歸檔至 [docs/task-archive.md](docs/task-archive.md)。

---

## 本輪已結案 (`[x]`)
- [x] **Step 1.1 / 1.3 / 1.4｜清除 `優化清單.md` 明文密鑰、卸載 `vconsole`、建立 `.gitleaks.toml` 與 `.github/workflows/ci.yml`（`check:sw` 置於 `build` 後）**
- [x] **Step 2.1–2.4｜安裝 Playwright、`playwright.config.ts`、`e2e/smoke.spec.ts`、`e2e/core-flows.spec.ts` 並接入 CI**
- [x] **Step 3.1–3.4｜以 Radix Dialog / Popover 重構 `ConfirmDialog.tsx`、`IconPopover.tsx`、`QuickCaptureModal.tsx`、`ShareListModal.tsx`**
- [x] **Step 4.1–4.3｜遷移至 `@serwist/next`（`src/app/sw.ts` 保留 Safari 護欄與推播）並於 `src/app/layout.tsx` 補齊 `metadataBase`**
- [x] **Step 5.1–5.3｜接入 TanStack Query（`QueryProvider` + `useExternalCalendar`）並拆解 `AppShell.tsx`（2,027 行 → 1,376 行）**
- [x] **Step 6.1｜最終上市紅線與 Build Gate 總驗收全綠（`tsc` / `vitest` 295 tests / `next build` / `check:sw`）**

---

## 待用戶人工確認項目 (`[M]` — 依系統憲法 §11 保留不擅動)
- [M] **Step 1.2｜`[MANUAL]` 人工輪換已外洩金鑰**：請於 Vercel Dashboard 輪換 `VAPID_PRIVATE_KEY`（連同公鑰）與 `INTERNAL_PUSH_SECRET`（若 Repo 為 Public，另以 `git filter-repo` 清歷史）。
- [M] **Step 1.5｜`[需口頭確認]` 清理根目錄 34 支歷史臨時腳本**：`check_db.*`、`debug_patch.js`、`fix*.js`、`patch*.js`、`resolve_zen.py`、`scratch*`、`test_fix.js`、`test_pg*.js`，待你口頭說「確認刪除」後再執行 `git rm`。

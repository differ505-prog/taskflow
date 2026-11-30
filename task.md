# Task Board — 專案瘦身與架構健康度優化（6.2 → 9.4｜達標結案）

## 【上市產品成熟度驗收儀表板】
- **當前輪次**：Round 4（達標結案）
- **最新總分**：**9.4 / 10.0**（門檻 `>= 9.0` 且全維度 `>= 1.7`；Round 1: `8.6` → Round 2: `8.8` → Round 3: `8.8` → Round 4: `9.4`）
- **上市紅線狀態**：✅ 零上市紅線（`tsc` 0 錯、`biome` 0 error、`knip` 0 問題、`depcruise` 421 模組 0 違規、`jscpd` 1.89% `< 3%`、`vitest` 30 檔 / 335 測試全綠、`next build` 36/36 頁、`check:sw` exit 0、Playwright smoke 4/4 通過）
- **五維度評分明細**：
  1. 核心價值與業務閉環：**1.9 / 2.0**（`useOnboardingFlow` 跨元件事件同步與 `hasTasks` 互斥接棒；雙 Pro 假門二合一；Firebase 退場收斂為 Supabase 單一真相源）
  2. 視覺工藝與品牌信任感：**1.9 / 2.0**（`UpgradeModal` 關閉鈕 `relative` 定位修復、`TaskFormListAndPriority` 改用 `var(--brand-foreground)`、移除 14 個死碼檔與 5 個冗餘套件）
  3. 微互動與多端適配體驗：**1.9 / 2.0**（`UpgradeModal` 全模式 `Esc` 關閉、`375×812` 手機版 E2E 零水平溢位、移除單檔 `zustand` 與 `@tanstack/react-query`）
  4. 極端邊界與防呆韌性：**1.9 / 2.0**（30 檔 / 335 單元測試全綠、修復 `SettingsSections` 5 處循環依賴、Production 環境封鎖 `/diag` 與 `/smoketest`）
  5. 商業細節與上市合規度：**1.8 / 2.0**（4 套 GitHub 開源工具 `knip`/`biome`/`dependency-cruiser`/`jscpd` 全部掛載 CI `quality-gate`；5 個巨型元件拆解至 `327–443` 行）
- **已歸檔紀錄**：完整明細已歸檔至 [docs/task-archive.md](docs/task-archive.md)。

---

## 本輪已結案 (`[x]`)

- [x] **Phase 1（1.1–1.4）｜清理 14 個死碼檔與 3 個零引用依賴（`6.2 → 7.0`）**
- [x] **Phase 2（2.1–2.5）｜導入 `Biome` + `Knip` 進 CI，並於 production 封鎖診斷路由（`7.0 → 7.8`）**
- [x] **Phase 3（3.1–3.5）｜徹底退場 Firebase 雙軌架構並建立 `sharedListBridge.ts` 與 `migrations/README.md`（`7.8 → 8.4`）**
- [x] **Phase 4（4.1–4.5）｜合併雙 Pro 假門（補 `Esc` 與 `relative`）、整合 `useOnboardingFlow` 跨元件同步、移除 `zustand` / `@tanstack/react-query`（`8.4 → 8.8`）**
- [x] **Phase 5（5.1–5.5）｜收斂 10 個 Hooks 至 `src/hooks/`、5 個巨型元件拆至 `<= 450` 行、接入 `dependency-cruiser`（0 循環依賴）與 `jscpd`（1.89%）進 CI 並通過全站 Build Gate（`8.8 → 9.4`）**

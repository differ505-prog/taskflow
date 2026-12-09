# Task Board — 方案 A：App Store 上市止血版 ＋ 手機版擠壓 Bug 修復（6.8 → 9.2｜達標結案）

## 【上市產品成熟度驗收儀表板】
- **當前輪次**：Round 2（達標結案）
- **最新總分**：**9.2 / 10.0**（門檻 `>= 9.0` 且全維度 `>= 1.7`；Round 0: `6.8` → Round 1: `7.8` → Round 2: `9.2`）
- **上市紅線狀態**：✅ 零上市紅線（`tsc` 0 錯、`biome` 0 error、`knip` 0 問題、`depcruise` 0 違規、`vitest` 31 檔 / 341 測試全綠、`next build` 36/36 頁、`check:sw` exit 0、深色模式亮色破口清零、Beta 字樣與主畫面假門清零）
- **五維度評分明細**：
  1. 核心價值與業務閉環：**1.9 / 2.0**（清除 `ZenDashboard` 兩處假門候補鈕、補齊全視圖 `VIEW_TITLES` 頁頭標題）
  2. 視覺工藝與品牌信任感：**1.8 / 2.0**（全站使用者介面 55 處深色模式亮色破口清零；滿版無白邊 Indigo App Icon 與無錯字 1200×630 / 1200×1200 OG 圖到位）
  3. 微互動與多端適配體驗：**1.9 / 2.0**（修復手機版 `isMobile` 失效誤掛拖曳手柄、`TaskListItem` 上下雙行滿寬標題防擠壓、`BoardDrawer` `FeedbackButton` 防穿透與安全區／flex 高度鏈）
  4. 極端邊界與防呆韌性：**1.8 / 2.0**（全站 7 項靜態與建置門檻全綠，清除暫存 `.tmp` 與未宣告依賴腳本）
  5. 商業細節與上市合規度：**1.8 / 2.0**（`LandingPage` 移除 Beta 並補 HIG 合規 Apple 登入開關、子任務改回 `font-sans`）
- **已歸檔紀錄**：完整明細已歸檔至 [docs/task-archive.md](docs/task-archive.md)。

---

## 本輪已結案 (`[x]`)

- [x] **Phase 1（1.1–1.5）｜手機版 4 大排版擠壓／標題空白／反饋鈕穿透 Bug 修復與驗證**
- [x] **Phase 2（2.1–2.4）｜全站使用者介面深色模式亮色硬編碼全面 Token 化（含 `CommandCenter` L311 與 11 處 `hover:bg-red-50`）**
- [x] **Phase 3（3.1–3.3）｜移除禪模式假門鈕、移除 `LandingPage` Beta 字樣＋補 Sign in with Apple 開關、修正中文子任務 `font-mono`**
- [x] **Phase 4（4.1–4.2）｜重製滿版無白邊 Indigo App Icon（512/192/180）與無錯字 OG 圖（1200×630 / 1200×1200）並清理產圖殘留檔**
- [x] **Phase 5（5.1）｜通過全站 Build Gate（`tsc` / `biome` / `knip` / `depcruise` / `vitest` 341 測 / `next build` 36 頁 / `check:sw`）**

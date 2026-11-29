# Task Board — 配色 × 字體 × 排版 + 自助模板工坊（6.7 → 9.4｜達標結案）

## 【上市產品成熟度驗收儀表板】
- **當前輪次**：Round 2（達標結案）
- **最新總分**：**9.4 / 10.0**（門檻 `>= 9.0` 且全維度 `>= 1.7`；Round 0: `6.7` → Round 1: `8.2` → Round 2: `9.4`）
- **上市紅線狀態**：✅ 零上市紅線（`tsc` exit 0、`vitest` 29 檔 / 324 測試全綠、`next build` 36/36 頁通過、`check:sw` exit 0、全站 `<= 10px` 糊字 0 處、`rgb(var(...)` 壞鏈 0 處）
- **五維度評分明細**：
  1. 核心價值與業務閉環：**1.9 / 2.0**（自助模板工坊完整打通「新建 / 清單一鍵存成 / 預覽套用 / `sourcePlan` 徽章 / 休眠與退場」雲端同步閉環）
  2. 視覺工藝與品牌信任感：**1.9 / 2.0**（Radix Sand × Indigo 雙主題主力對比 `5.19:1–9.87:1`、7 處硬寫 `#fff` 改用 `var(--brand-foreground)` 達 `6.29:1`、`Geist + Geist Mono + Noto_Sans_TC` + 1px 髮絲線）
  3. 微互動與多端適配體驗：**1.8 / 2.0**（`Card.tsx` hover 浮起生效、Radix Dialog 預覽窗、`44px` 觸控熱區、`Sidebar` 與 `BottomNavigation` 雙端共用 `useSaveListAsTemplate`、IME 防護）
  4. 極端邊界與防呆韌性：**1.9 / 2.0**（`normalizeCustomTemplates` 上限與防呆、`templates.test.ts` 覆蓋、空清單與達上限溫柔引導）
  5. 商業細節與上市合規度：**1.9 / 2.0**（`系統憲法.md` 與 `優化清單.md` 歸檔至 `docs/archive/`、`.cursor/rules/global.mdc` 瘦身至 59 行純安全護欄、視覺規範收斂至 `DESIGN_SYSTEM.md`）
- **已歸檔紀錄**：完整明細已歸檔至 [docs/task-archive.md](docs/task-archive.md)。

---

## 本輪已結案 (`[x]`)

- [x] **Step 1｜導入 `@radix-ui/colors` 12 階 WCAG AA 色彩系統並修復全部深淺對比（Light `6.17:1` / Dark `6.29:1`）**
- [x] **Step 2｜升級 `Geist` + `Geist Mono` + `Noto_Sans_TC` 商業字體棧與繁中光學字距**
- [x] **Step 3｜全站 `text-[8px]` / `text-[9px]` / `text-[10px]` 全面歸零（0 處糊字）**
- [x] **Step 4｜建立 1px 髮絲線邊界（`.card` & `Card.tsx` hover 陰影生效）**
- [x] **Step 5｜核心 5 視圖硬編碼色彩收斂與 KPI `font-mono tabular-nums` 排版打磨**
- [x] **Step 6｜WCAG AA 對比度與 Build Gate 總檢查全綠（`tsc` / `vitest` 324 tests / `next build` 36 頁 / `check:sw`）**
- [x] **Step 7｜歸檔 `系統憲法.md`、`優化清單.md` 至 `docs/archive/` 並瘦身 `.cursor/rules/global.mdc`（59 行）**
- [x] **Step 8｜自助模板工坊完整落地（免改 DB 雲端同步、`applyTemplate`/`buildTemplateFromList` 接通 `sourcePlan`、桌機/手機「存為模板」+ 設定頁「我的模板／精選範本」工坊）**

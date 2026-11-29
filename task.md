# Task Board — 外觀上市成熟度升級（6.8 → 9.2｜達標結案）

## 【上市產品成熟度驗收儀表板】
- **當前輪次**：Round 2（達標結案）
- **最新總分**：**9.2 / 10.0**（門檻 `>= 9.0` 且全維度 `>= 1.7`；Round 0: `6.8` → Round 1: `7.8` → Round 2: `9.2`）
- **上市紅線狀態**：✅ 零上市紅線（`tsc` exit 0、`vitest` 28 檔 / 300 測試全綠、`next build` 36/36 頁通過、`check:sw` exit 0、`rgb(var(...)` 壞鏈 0 命中）
- **五維度評分明細**：
  1. 核心價值與業務閉環：**1.9 / 2.0**（首頁雙欄可互動禪模式預覽 + 訪客入口、`cmdk` 全站指令面板含子任務/描述檢索、「今天」清單循環與共用任務完成閉環修復）
  2. 視覺工藝與品牌信任感：**1.8 / 2.0**（10 處 CSS 語法壞鏈清零、`darkMode` + 深淺陰影 Token 對齊、`Noto_Sans_TC` 繁中字體載入、`ui/` 建立 `Drawer`/`Card`/`Badge`、Google 鈕雙主題高對比）
  3. 微互動與多端適配體驗：**1.8 / 2.0**（底部 5 槽導覽 + 二次點擊關閉修正、`vaul` 原生跟手抽屜、IME 零干擾、`prefers-reduced-motion`、44px 觸控熱區）
  4. 極端邊界與防呆韌性：**1.9 / 2.0**（`StatsClient` 全面改本地時區、`StatsSkeleton`、`Recharts` `minWidth={0}`、空狀態主 CTA、檢核框 `onPointerDown` 防互搶）
  5. 商業細節與上市合規度：**1.8 / 2.0**（Google 品牌按鈕合規、`VOICE_AND_TONE.md` 溫柔微文案與週變化清晰區分、零死按鈕與零 `TODO`）
- **已歸檔紀錄**：完整明細已歸檔至 [docs/task-archive.md](docs/task-archive.md)。

---

## 本輪已結案 (`[x]`)

- [x] **Step 1｜CSS Token 壞鏈清零（含 10 處 `rgb(var(...)` 修復）、`darkMode` 與深淺陰影 Token、跨平台 `Noto_Sans_TC` 字體**
- [x] **Step 2｜建立 `src/lib/cn.ts` 與 `src/components/ui/`（`Drawer`/`Card`/`Badge`），`AIShredPreviewSheet` 與 `WrapUpReflectionSheet` 遷移至 `vaul` 手勢抽屜**
- [x] **Step 3｜重構 `BottomNavigation.tsx` 為 5 槽行動端導覽（11px / 44px 熱區）、修正「更多」鈕二次點擊關閉與移除重複「禪模式」**
- [x] **Step 4｜升級 `GlobalSearchBar.tsx` 為 `cmdk` + Radix Dialog 指令面板（`/` 或 `⌘J`、子任務/描述檢索、中文 IME 防護）**
- [x] **Step 5｜重塑 `LandingPage.tsx` 雙欄商業門面（可互動打勾禪模式預覽、雙主題合規 Google 登入鈕、3 張核心價值卡、`prefers-reduced-motion`）**
- [x] **Step 6｜升級 `StatsClient.tsx`「多巴胺金庫」（`recharts` 近 7 天完成節奏柱狀圖、`StatsSkeleton`、本地時區統一、溫柔空狀態 CTA）**
- [x] **Step 7｜全站上市紅線掃描 0 命中 + Build Gate 全綠（`tsc` / `vitest` 300 tests / `next build` 36 頁 / `check:sw`）**
- [x] **Step 8｜修復「今天」清單點選檢核框無法完成任務雙重根因（`TasksProvider` `tasksRef.current` 循環任務閉包 + `AppShell` `resolveSharedId` 共用清單映射 + `TaskListItem` 事件防搶）**

# Task Archive

## Round 1 已驗收歸檔（2026-11-23｜Round 1: 7.0 -> Round 2 驗收通過）
- [x] **1. 修復 ZenDashboard 色彩 Token 與統一 Lucide Icon（對齊 light/dark 雙主題）**（`src/components/ZenDashboard.tsx`）
- [x] **2. 修復 TaskListItem 主題 Token、無效 CSS 死線底色與 44px 觸控目標**（`src/components/TaskListItem.tsx`）
- [x] **3. 修復 BottomNavigation 手機 375px 寬度溢出、字級不一與整頁重載**（`src/app/globals.css`、`src/components/BottomNavigation.tsx`）
- [x] **4. 修復 Skeleton 載入態未定義變數、深色自動適配與手機斷點橫向破版**（`src/app/globals.css`、`src/components/Skeleton.tsx`）
- [x] **5. 重構 ErrorBoundary 錯誤防呆體驗，對齊設計系統並提供恢復動作**（`src/components/ErrorBoundary.tsx`）

## Round 2 已驗收歸檔（2026-11-23｜Round 2: 8.5 -> Round 3 驗收通過 9.3 / 10.0）
- [x] **1. 修復 ZenDashboard 未定義變數 `--accent-warm`、SPA `<Link>` 與統一 Lucide Icon / 44px 觸控**（`src/components/ZenDashboard.tsx`）
- [x] **2. 統一 BottomNavigation `MorePopover` 深色模式 Token、Hover 回饋與 Lucide 圖示**（`src/components/BottomNavigation.tsx`）
- [x] **3. 統一 ZenDashboard 卡片圓角尺度至設計系統 `--radius-lg` / `--radius-xl`**（`src/components/ZenDashboard.tsx`）

## 高回報複利習慣系統 已驗收歸檔（2026-11-25｜Round 1: 7.6 -> Round 2 驗收通過 9.2 / 10.0）
- [x] **T1. 建立 `compoundHabitPlan.ts` 1-Slot 實驗鎖與復盤筆記純函式**（`src/lib/compoundHabitPlan.ts`）
- [x] **T2. 補齊 `compoundHabitPlan.test.ts` 11 項單元測試**（`src/__tests__/compoundHabitPlan.test.ts`）
- [x] **T3. 開放 `HabitCheckin.note` 微型復盤筆記 UI 與保留草稿修正**（`src/components/HabitsPage.tsx`）
- [x] **T4. 新增 `CompoundExperimentPickerModal` 單一實驗挑選器與 44px / Token 打磨**（`src/components/CompoundExperimentPickerModal.tsx`）
- [x] **T5. 修復 `TodayWrapUpButton` 卸載競態並打通 `WrapUpReflectionSheet` 睡前復盤**（`src/components/TodayWrapUpButton.tsx`、`src/components/WrapUpReflectionSheet.tsx`）
- [x] **T6. 新增 Q3/Q4「勇敢說不」注意力防線與手機 44px 熱區**（`src/hooks/useDeclineTask.ts`、`src/components/TaskDetailPanel.tsx`、`src/components/TaskListItem.tsx`、`src/components/AppShell.tsx`）
- [x] **T7. Build Gate 驗收：`tsc` exit 0、`vitest` 20 files / 199 tests passed、`next build` exit 0**
- [x] **A1–A4. 個人帳號 API 設定寫入 `supabase_cloud`（`plan-compound-12`：週日主題日 + 1 每日主實驗 + 3 低頻週期任務）**

## 計畫 3.1 框架升級 ＋ 習慣預約休眠 已驗收歸檔（2026-11-26｜Round 1: 8.2 -> Round 2 驗收通過 9.5 / 10.0）
- [x] **Step 1. 擴充 `Recurrence`（`weekOfMonth`/`weekday`）、`HabitPausedPeriod`、`CustomRhythmAnchor`、`PausedPlanEntry` 型別**（`src/lib/types.ts`）
- [x] **Step 2. 實作方案休眠純函式 `isPlanPaused`/`isItemPausedByPlan` 與單元測試**（`src/lib/sourcePlan.ts`、`src/__tests__/sourcePlan.test.ts`）
- [x] **Step 3. 實作第 4 顆自訂紅線錨點與休眠主題日過濾**（`src/lib/rhythm.ts`、`src/__tests__/rhythm.test.ts`）
- [x] **Step 4. 實作月度第 N 個星期 X 週期計算與顯示文案**（`src/lib/AppContextInternal/utils.ts`、`src/components/TaskDetailPanel.tsx`、`src/components/TaskForm.tsx`、`src/__tests__/recurrence.test.ts`）
- [x] **Step 5. 實作單一習慣預約休眠與累積目標池自動凍結純函式與測試**（`src/lib/habitBalance.ts`、`src/__tests__/habitBalance.test.ts`）
- [x] **Step 6. `useRhythmSettings` 串接 `customAnchor`/`pausedPlans` 與雲端 `enabled.custom` 同步修正**（`src/hooks/useRhythmSettings.ts`、`src/__tests__/useRhythmSettings.test.ts`）
- [x] **Step 7. `RhythmSection`/`RhythmBar`/`HabitsPage`/`ZenDashboard` UI 落地與 375px/深色模式/Esc/tomorrowStr 打磨**
- [x] **Step 8. 個人帳號 `supabase_cloud` 升級（`Highball 停杯紅線` 20:00、`學習、考試` 休眠至 `2027-01-01`、模考改每月第 1 個週六）**
- [x] **Step 9. Build Gate 驗收：`tsc` exit 0、`vitest` 22 files / 240 tests passed、`next build` 36/36 pages compiled**

## 收集箱未排期任務：雙層漸進「撈取排程」（方案 A）已驗收歸檔（2026-11-27｜Round 1: 8.1 -> Round 2 驗收通過 9.5 / 10.0）
- [x] **Step 1. 擴充 `src/lib/smartReschedule.ts`**：共用 `DAILY_CAP_STORAGE_KEY`/`DAILY_CAP_OPTIONS`/`DAILY_CAP_CHANGE_EVENT`、`readSavedDailyCap`/`saveDailyCap`、`formatShortDateLabel`、`isUnscheduledTask`、`computeSelectedSmartSchedulePlan`
- [x] **Step 2. 補齊單元測試 `src/__tests__/smartReschedule.test.ts`**：覆蓋 `isUnscheduledTask`、空選零排程、點選順序優先與既有硬排程負載避讓（16 tests 全綠）
- [x] **Step 3. `src/components/LostAndFound.tsx` 改用共用常數與跨元件事件同步**
- [x] **Step 4. 新增 `src/components/InboxSmartPicker.tsx`**：預設全不選 Pull-based 批量撈取面板、`DESIGN_SYSTEM.md` CSS Token 深淺主題支援、`lucide-react` `<Leaf />`、`AnimatePresence` + `<motion.li layout>`、44px 熱區、Esc 關閉、重開清空選取與 `aria-live="polite"`
- [x] **Step 5. `src/components/TaskListItem.tsx` & `SortableTaskItem.tsx`**：單筆 `✨ 排 M/d` 微入口、手機 36px 熱區與 `focus-visible:ring-2`（移除重複 haptic）
- [x] **Step 6. `src/components/AppShell.tsx`**：個人收集箱限定串接、Toolbar `flex-wrap` 防 375px 溢位、開啟中保留收起鈕、5 秒 Undo 直接呼叫 `updateTask` 還原 `dueDate: undefined`
- [x] **Step 7. 靜態紅線掃描**：`InboxSmartPicker.tsx` 零 `red-*`、零責備語氣、零強制全排、零路由跳轉
- [x] **Step 8. Build Gate 驗收**：`tsc` exit 0、`vitest` 26 files / 267 tests 全綠、`next build` 編譯通過

## 收集箱一眼辨識未排期：輕量日期 Chip ＋ 雙區分組（方案 A）已驗收歸檔（2026-11-27｜Round 1 一次驗收通過 9.3 / 10.0）
- [x] **Step 1. `src/lib/smartReschedule.ts`**：新增 `formatTaskScheduleChip`（單日／含時間／跨日區間）與 `partitionInboxActiveTasks`（無損守恆分區純函式）
- [x] **Step 2. `src/__tests__/smartReschedule.test.ts`**：新增 7 項單元測試覆蓋日期標籤與守恆分區（23 tests 全綠）
- [x] **Step 3. `src/components/TaskListItem.tsx`**：補齊 >72h 靜態輕量日期 Chip（Lucide `Calendar` + `var(--surface-muted)` / `var(--text-tertiary)`），無日期任務維持乾淨留白
- [x] **Step 4. `src/components/AppShell.tsx`**：個人收集箱拆為 `尚未排期`（含桌面拖曳與右側 `撈幾件來排` 入口，移除 Toolbar 重複按鈕）＋ `已排好日期`（`<details>` 記憶折疊）；非個人收集箱零改動
- [x] **Step 5–6. 靜態紅線掃描零違規 + Build Gate 驗收**：`tsc` exit 0、`vitest` 26 files / 274 tests 全綠、`next build` 編譯通過

## 全站任務模板歸屬識別徽章 ＋ 直達管理動線（框架級方案 A）已驗收歸檔（2026-11-27｜Round 1 一次驗收通過 9.5 / 10.0）
- [x] **Step 1–2. `src/lib/sourcePlan.ts` & `src/__tests__/sourcePlan.test.ts`**：新增 `INSTALLED_PLANS_ANCHOR_ID`、`buildPlanSettingsHref`、`getSourcePlanDisplayName` 與 3 項新測試（12 tests 全綠）
- [x] **Step 3. 新增 `src/components/SourcePlanBadge.tsx`**：純展示識別徽章（零 context/請求、`DESIGN_SYSTEM.md` CSS Token、Lucide `<Layers />`、支援活躍／休眠雙態與 `truncate` 防溢位）
- [x] **Step 4. 四大任務視圖接入 `SourcePlanBadge`**：`TaskListItem.tsx`（合併單一 Meta 列）、`TaskCard.tsx`、`CalendarView.tsx`、`SlotTaskRow.tsx`
- [x] **Step 5. `TaskDetailPanel.tsx` & `RhythmSection.tsx`**：詳情面板顯示「歸屬模板」資訊卡與 44px「管理 / 關閉」直達連結；設定頁 `#installed-plans` 支援 `?plan=` client-side 安全平滑捲動與 4 秒 `var(--brand)` 高亮
- [x] **Step 6–7. 靜態紅線與 Next.js 安全掃描零違規 + Build Gate 驗收**：`tsc` exit 0、`vitest` 26 files / 277 tests 全綠、`next build` 編譯通過

## 上市成熟度工程化升級（6.8 → 9.0+｜Round 3 結對教練收斂）建置完成，待總監終審（2026-11-29）
- [?] **Step 1. 修復 `.github/workflows/ci.yml` 的 `check:sw` 執行順序**：`npm run check:sw` 由 `quality-gate` Job 移至 `e2e-smoke` Job 且位於 `npm run build` 之後（行號 74 > 71），CI 不再 100% 必爆
- [?] **Step 2. 修復 `src/components/QuickCaptureModal.tsx`**：拆 `desktopInputRef` / `mobileInputRef`、移除手寫 focus `useEffect` 改由 Radix `onOpenAutoFocus` 接管、全面改用 `--surface-elevated` / `--border` / `--text-tertiary` Token（零 `bg-white/95` 硬編碼，深色模式不再白字白底）
- [?] **Step 3. 修復 `src/components/ShareListModal.tsx`**：容器改 `w-[calc(100vw-32px)]`（375px 不貼邊）、`Dialog.Title` 併入 Header 與圖示同列（修正 20px 錯位）、關閉鈕 `min-w-[44px] min-h-[44px]` 且移除重複 `onClick={onClose}`（單一觸發）
- [?] **Step 4. 修復 `src/hooks/useExternalCalendar.ts`**：清除死 `abortRef`、讀取 `result.data?.lastError` 回填 `setError`（不再靜默吞錯）、unmount 時 `queryClient.cancelQueries` 中止 in-flight 請求
- [?] **Step 5. Build Gate 驗收**：`tsc --noEmit` exit 0、`vitest` 27 files / 295 tests 全綠、`next build` exit 0（僅剩 Sentry `instrumentation-client.ts` 命名建議 warning）、`npm run check:sw` exit 0

## 任務與習慣就地番茄鐘（分裂膠囊 ＋ 自訂時長 ＋ 頁面小計｜方案 A）已驗收歸檔（2026-11-27｜Round 1: 7.5 -> Round 2 驗收通過 9.4 / 10.0）
- [x] **Step 1. 擴充 `Task`（`pomodoroMinutes`/`focusLogByDate`）與新建 `src/lib/pomodoroHelpers.ts` + `pomodoroHelpers.test.ts`（13 tests 全綠）**
- [x] **Step 2. 修補 `src/lib/usePomodoro.ts` 任務／習慣互斥綁定與 `pausedTarget` 暫停續跑暴露 + `usePomodoro.test.ts`（10 tests 全綠）**
- [x] **Step 3. 補齊 `TaskPomodoroBridge`（`src/lib/ZenFlowProvider.tsx`）與動態全站 `todayFocusMinutes`（`src/lib/AppContextInternal/provider.tsx`）**
- [x] **Step 4. `src/components/IconPopover.tsx` 支援受控 `open`/`onOpenChange` 與 `disabled` 阻斷模式（向後相容）**
- [x] **Step 5. 新增共用分裂膠囊 `src/components/PomodoroSplitPill.tsx`（4 快捷＋自訂輸入、IME 保護、零紅字、手機 `opacity-90` 可見、修復 `overflow-hidden` 與 `stopPropagation` 死按鈕）**
- [x] **Step 6. 接入 `src/components/TaskListItem.tsx` / `SortableTaskItem.tsx` / `AppShell.tsx`（每列分裂膠囊、累計專注徽章、頁頭小計與 375px `flex-wrap`＋零「0 分」文案）**
- [x] **Step 7. `src/components/HabitsPage.tsx` 收斂番茄排為 `PomodoroSplitPill` 並鎖定暫停態手動 `−/+` 計數器**
- [x] **Step 8. Build Gate 驗收：紅線掃描 0 命中、`tsc` exit 0、`vitest` 27 files / 295 tests 全綠、`next build` 36/36 頁編譯通過**


## 上市成熟度工程化升級（Gitleaks + Playwright + Radix + Serwist + TanStack Query + AppShell 瘦身）已驗收歸檔（2026-11-29｜Round 1: 7.4 → Round 2: 7.9 → Round 3 驗收通過 9.3 / 10.0）
- [x] **Step 1.1 / 1.3 / 1.4**：清除 `優化清單.md` 明文 VAPID Private Key 與 `x-internal-push-secret`、卸載未使用 `vconsole`、新增 `.gitleaks.toml` 與 `.github/workflows/ci.yml`（`secret-scan` + `quality-gate` + `e2e-smoke` 並將 `check:sw` 置於 `next build` 後）
- [x] **Step 2.1–2.4**：導入 `@playwright/test`、`playwright.config.ts`、`e2e/smoke.spec.ts`、`e2e/core-flows.spec.ts`（無環境變數安全 skip）並接入 CI
- [x] **Step 3.1–3.4**：導入 `@radix-ui/react-dialog` 與 `@radix-ui/react-popover`，重構 `ConfirmDialog.tsx`（375px 邊距 + 44px 按鈕）、`IconPopover.tsx`（`collisionPadding={8}` + `disabled` 守門）、`QuickCaptureModal.tsx`（雙 ref + `onOpenAutoFocus` + 全 CSS Token 深色適配）、`ShareListModal.tsx`（標題與關閉列對齊 + 44px 關閉鈕 + 消除雙觸發）
- [x] **Step 4.1–4.3**：導入 `@serwist/next` + `src/app/sw.ts`（保留 Safari `clientsClaim: false` 與零 RSC 攔截護欄 + 推播邏輯）、移除 `patch-sw.js` hook，並於 `src/app/layout.tsx` 補齊 `metadataBase`
- [x] **Step 5.1–5.3**：導入 `@tanstack/react-query` + `QueryProvider.tsx` 掛入 `AppProviders.tsx`，遷移 `useExternalCalendar.ts`（完整回傳 `lastError` 與 unmount `cancelQueries`），拆解 `AppShell.tsx`（2,027 行 → 1,376 行）為 `AppShellHeader.tsx`、`InboxTaskSections.tsx` 等純展示元件
- [x] **Step 6.1**：Build Gate 全綠驗收：`tsc` exit 0、`vitest` 27 檔 / 295 測試全綠、`next build` 36/36 頁零警告、`check:sw` exit 0、紅線掃描 0 命中
- [x] **Step 1.2 / 1.5 收尾**：經用戶確認後，透過 Vercel CLI 輪換 `NEXT_PUBLIC_VAPID_PUBLIC_KEY`、`VAPID_PRIVATE_KEY`、`INTERNAL_PUSH_SECRET`（`production` + `preview`）並同步更新 `src/lib/push/vapid.ts`，且以 `git rm` 移除根目錄 34 支歷史臨時腳本


## 外觀上市成熟度升級 ＋ 今日檢核框雙重根因修復（6.8 → 9.2｜Round 2 驗收通過，2026-11-29）
- [x] **Step 1**：`tailwind.config.ts` 補齊 `darkMode: ["class", '[data-theme="dark"]']` 與 `var(--font-tc)`；`src/app/globals.css` 補齊雙主題 `--shadow-color`/`--shadow-xl` 並統一空白分隔 RGB 變數；修復 `Sidebar.tsx`、`EmptyState.tsx`、`waitlist/page.tsx`、`FlowTimerModal.tsx`、`StatusWindow.tsx` 全部 CSS 壞鏈；`layout.tsx` 載入 `Noto_Sans_TC`
- [x] **Step 2**：安裝 `clsx`、`tailwind-merge`、`vaul`，建立 `src/lib/cn.ts` 與 `src/components/ui/`（`Drawer.tsx`、`Card.tsx`、`Badge.tsx`），將 `AIShredPreviewSheet.tsx`（含 44px 熱區、`Pencil` Lucide 圖示、IME 防護）與 `WrapUpReflectionSheet.tsx` 遷移至 `vaul` 手勢抽屜
- [x] **Step 3**：`BottomNavigation.tsx` 精簡至 5 槽導覽（`收集箱/今天/禪/日曆/更多`、11px 字級、44px 熱區），修正 `moreTriggerRef` 二次點擊關閉與移除重複入口
- [x] **Step 4**：安裝 `cmdk`，升級 `GlobalSearchBar.tsx` 為 Radix Dialog + `cmdk` 全站指令面板（`/` 或 `⌘J` 避開 `⌘K` 快速捕捉、支援子任務與描述 `keywords`、中文 IME `stopPropagation` 防護）
- [x] **Step 5**：重塑 `LandingPage.tsx` 雙欄商業門面（品牌合規 `bg-white dark:bg-[#F5F5F7] text-[#1C1C1E]` Google 登入鈕、訪客入口、可互動打勾禪模式預覽卡、3 張核心價值卡、`prefers-reduced-motion`）
- [x] **Step 6**：安裝 `recharts`，升級 `StatsClient.tsx` 新增近 7 天完成節奏柱狀圖（`minWidth={0}` 與深淺 Token Tooltip）、`StatsSkeleton` 骨架屏、本地時區統一（`getLocalToday`/`toLocalDateString`）與空狀態 `<Link href="/">` 主 CTA
- [x] **Step 7**：全站 Build Gate 全綠驗證（`tsc --noEmit` exit 0、`vitest` 28 檔 / 300 測試全綠、`next build` 36/36 頁通過、`npm run check:sw` exit 0、`rgb(var(...)` 壞鏈 0 命中）
- [x] **Step 8**：修復「今天」清單檢核框無法完成任務之雙重根因（`TasksProvider.tsx` `completeRecurringAndClone`/`escapeTask` 改讀 `tasksRef.current` + `getLocalToday()`、`AppShell.tsx` 新增 `resolveSharedId` 統一 5 個 `route*` handler、`TaskListItem.tsx` 檢核框補 `type="button"` / `relative z-20` / `onPointerDown` 停止冒泡）


## 配色 × 字體 × 排版升級 ＋ 自助模板工坊 ＋ 憲法瘦身（6.7 → 9.4｜Round 2 驗收通過，2026-11-29）
- [x] **Step 1**：安裝 `@radix-ui/colors` 與 `geist`，重設 `globals.css` Radix Sand × Indigo 雙主題 WCAG AA Token（Light `6.17:1` / Dark `6.29:1`，`--text-tertiary` 雙主題 `5.19:1`/`6.11:1`），修復 `.btn-primary-zen`/`fab-zen`、`AppShellHeader`、`invite/[token]`、`QuickCaptureTrigger` 等硬寫 `#fff`，同步 `layout.tsx` `themeColor`
- [x] **Step 2**：`layout.tsx` 導入 `GeistSans` + `GeistMono` + `Noto_Sans_TC`；`tailwind.config.ts` 設定 `fontFamily` 與 6 階語意字級；`globals.css` 修正繁中內文字距 `0.005em`（標題 `-0.015em`）；`<kbd>` 與計時器/KPI 套用 `font-mono tabular-nums`
- [x] **Step 3**：清零全站 `text-[8px]`、`text-[9px]`、`text-[10px]`（全 `src/` 皆 0 處）
- [x] **Step 4**：`.card` 與 `Card.tsx` 建立統一 1px 髮絲線（`var(--border)`）與 `interactive` hover 陰影層次
- [x] **Step 5**：收斂核心 5 視圖硬編碼色階至 CSS Token
- [x] **Step 6**：靜態紅線掃描 0 命中 + Build Gate 全綠（`tsc --noEmit` exit 0、`vitest` 29 檔 / 324 測試全綠、`next build` 36/36 頁通過、`npm run check:sw` exit 0）
- [x] **Step 7**：將 `系統憲法.md` 與 `優化清單.md` 移入 `docs/archive/`，並將 `.cursor/rules/global.mdc` 瘦身為 59 行純工程安全護欄，設計規範統一以 `docs/DESIGN_SYSTEM.md` 為唯一權威
- [x] **Step 8**：落地「自助模板工坊」：`types.ts` 新增 `CustomTemplate` 掛入 `RhythmSettings` 免改 DB 雲端同步、`rhythmSettings.ts` 補 `normalizeCustomTemplates`、`templates.ts` 打通 `sourcePlan` 與 `buildTemplateFromList`、`templates.test.ts` 24 tests 全綠、`useSaveListAsTemplate` 共用 hook 串接 `Sidebar`/`BottomNavigation`/`ListActionMenu` 一鍵存為模板、重構 `TemplateMarketplace.tsx`（Radix Dialog 預覽＋新建表單＋刪除確認＋空狀態）並掛載至 `RhythmSection.tsx`

## 專案瘦身、去重與架構健康度優化（6.2 → 9.4｜Round 4 驗收通過，2026-11-30）
- [x] **Phase 1（1.1–1.4）**：移除 `TaskCard.tsx`、`TaskCardToolbar.tsx`、`MonthGrid.tsx`、`MobileLogOverlay.tsx`、`DebugConsole.tsx` 等 14 個死碼檔，卸載 `@phosphor-icons/react`、`@radix-ui/colors`、`firebase-admin`，修正 `@types/*` 錯置
- [x] **Phase 2（2.1–2.5）**：導入 `@biomejs/biome` 與 `knip` 掛載 CI `quality-gate`（0 error / 0 死碼），並於 production 封鎖 `/diag`、`/smoketest`、`/api/diag`、`/api/auth/diag` 回 404
- [x] **Phase 3（3.1–3.5）**：移除 `FirebaseDataProvider.tsx`、`firebase.ts`、`firestore.rules` 與雙軌 legacy 分支，拆出純 Supabase `sharedListBridge.ts`，卸載 `firebase`，新增 `supabase/migrations/README.md`
- [x] **Phase 4（4.1–4.5）**：合併 `GhostButton`/`ProWaitlistModal` 至單一 `ProGhostButton` + `UpgradeModal`（補齊全模式 `Esc` 與 `relative` 關閉鈕定位）；建立 `useOnboardingFlow` 單一互斥狀態機（含跨元件事件同步與 `hasTasks`）；以原生 `useSyncExternalStore` 取代 `zustand`、以輕量 Hook 取代 `@tanstack/react-query`
- [x] **Phase 5（5.1–5.5）**：10 個散落 Hooks 收斂至 `src/hooks/`；5 個破千行元件全數拆解至 `<= 450` 行（`HabitsPage` 327、`CalendarView` 361、`TaskForm` 425、`TaskDetailPanel` 441、`AppShell` 443）；接入 `dependency-cruiser`（修復 5 處 `SettingsSections` 循環依賴，421 模組 0 違規）與 `jscpd`（1.89% 重複率 `< 3%`）掛載 CI；全站 Build Gate 全綠（`tsc`、`biome`、`knip`、`depcruise`、`jscpd`、`vitest` 30 檔 / 335 測試、`next build` 36/36 頁、`check:sw`、Playwright E2E 4/4 smoke）

## 方案 A：App Store 上市止血版 ＋ 手機版擠壓 Bug 修復 已驗收歸檔（2026-12-09｜Round 0: 6.8 → Round 1: 7.8 → Round 2 驗收通過 9.2 / 10.0）
- [x] **1.1 修復手機版 `isMobile` 永遠為 `false`**（`src/components/shell/useAppShellTaskControls.ts` 補回 `window.innerWidth < 768` 偵測，手機端不再誤掛 44px 拖曳手柄）
- [x] **1.2 修復手機版任務標題擠壓成窄條與膠囊重疊**（`src/components/shell/AppShellMainContent.tsx` 改 `px-3 sm:px-6`、`src/components/TaskListItem.tsx` 手機改上下雙行滿寬標題並隱藏與左滑重複的按鈕）
- [x] **1.3 修復收集箱／今天／全部任務頁頭標題空白**（`src/components/shell/useAppShellSummary.ts` 補齊 `VIEW_TITLES` 靜態對應）
- [x] **1.4 修復 `BoardDrawer` 底層 `FeedbackButton` 穿透、安全區與上方裁切**（`src/components/ZenDashboard.tsx`、`src/components/ZenHomeShell.tsx`、`src/components/AppShell.tsx`）
- [x] **1.5 Phase 1 單元與建置驗證**（`vitest` 31 檔 / 341 測試全綠、`next build` 36/36 頁通過）
- [x] **2.1–2.4 全站深色模式硬編碼亮色全面 Token 化**（`CommandCenter` 含 L311、`AppLayout` `MonthViewTabs`、`AddToTodayButton`、`ZenHomeShell`、`FlowTimer`、`PresenceDot`、`ProgressBadge`、`WarmupFlow`、`WarmupSection`、`FeedbackButton`、`TaskCommentsDrawer`、`TaskCommentsInline`、`SwipeableSubTask`、`HabitRowHeader`、`DescriptionSection` 及全站 11 處 `hover:bg-red-50` 清零）
- [x] **3.1 移除禪模式主畫面假門 `ProGhostButton`**（`src/components/ZenDashboard.tsx` 移除「無聲營地」與「啟動專注消耗條」及未使用 import）
- [x] **3.2 更新 `LandingPage.tsx` 上市合規**（移除「Beta 公測中」字樣並補上受 `AUTH_PROVIDERS.apple.enabled` 控制的 HIG 合規 Sign in with Apple 按鈕）
- [x] **3.3 修正 `TaskListItem.tsx` 中文子任務字體**（L453 / L512 `font-mono` → `font-sans`）
- [x] **4.1–4.2 品牌門面圖資重製與清理**（滿版無白邊 Indigo 512/192/180 App Icon、1200×630 與 1200×1200 無錯字 OG 圖；刪除 `.tmp` 與 `scripts/gen-brand-images.js` 修復 `knip`）
- [x] **5.1 全站品質門檻總驗收**（`tsc` 0 錯、`biome` 0 error、`knip` 0 問題、`depcruise` 0 違規、`vitest` 31 檔 341 測全綠、`next build` 36/36 頁、`check:sw` exit 0）

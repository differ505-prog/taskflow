# AGENTS.md — TaskFlow (`differ505-prog/taskflow`)

本文件是給 AI 代理（含 Meta Muse）與協作者共用的專案管理與工程規範。**唯一視覺、配色、字體與排版權威是 `docs/DESIGN_SYSTEM.md`。**

## 1. 專案概覽

- **Repo**: `https://github.com/differ505-prog/taskflow`（預設分支 `main`）
- **技術棧**: Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS 3.4 + Serwist PWA
- **後端與外部服務**（金鑰一律放平台環境變數／vault，禁止 commit）:
  - **Supabase**: Auth / Realtime / shared list sync
  - **Firebase**: 個人任務同步、Storage 附件上傳、Firebase Admin（見 `README.md` 與 `.env.local.example`）
  - **Vercel**: 部署與 3 個 Cron Job（見 `vercel.json`）
  - **Resend**: Email 通知與週報
  - **Gemini API**: AI 任務粉碎機
  - **Sentry / PostHog / Web Push (VAPID)**: 錯誤追蹤、分析、推播
- **任務與設計文件**: `task.md`（任務板）、`docs/DESIGN_SYSTEM.md`（設計規範）、`docs/task-archive.md`（歷史結案）、`openspec/`（規格）、`bug案例.md`（已知案例）

> 注意：`README.md` 的技術棧區段仍寫 `LocalStorage`，實作以目前程式碼與 `.env.local.example` 為準。

## 2. 開發與驗證門檻（CI 對應 `.github/workflows/ci.yml`）

改動程式碼後，提交前必跑且**必讀完整 stderr 與 exit code**（禁止跑完就當成功）：

```bash
npx tsc --noEmit
npm run lint:biome
npm run check:deadcode
npm run check:arch
npm run check:dup
npm test
npm run build
npm run check:sw
```

若有 UI / 流程變動，補跑：

```bash
npm run test:e2e:smoke
```

## 3. 版控與部署紀律

- **分支策略**: 優先開分支發 PR 並等 CI 全綠，不要直接 force push `main`。
- **需人工口頭確認的破壞性動作**: `git push --force` / `--force-with-lease`、`git reset --hard`、`git clean -fd`、刪除檔案、覆寫 `.env*`、變更 production 環境變數或資料庫破壞性 migration。
- **Commit message 必含 `deploy:` 前綴**:
  - `deploy: main` — 部署 production
  - `deploy: preview-only` — 僅 Vercel preview
  - `deploy: skip-deploy` — 純文件或設定
- **機密安全**: 禁止在對話、Issue、PR、commit 貼出任何 API key / token / private key。CI 會跑 Gitleaks 掃描全歷史。
- **本地環境**: 嚴禁啟動、重啟或終止系統既有服務或占用的既有 port（例如 `:8787`）。

## 4. 關鍵工程安全護欄（摘自 `.cursor/rules/global.mdc`）

- **§5 失物招領情緒防線**: 修改 `LostAndFound.tsx` 時，禁止任何紅色系（`bg-red-*` / `text-red-*`）、禁止驚嘆號 / 抖動動畫 / 倒數計時、禁止 Cron / `setInterval` 自動刪除或標記過期、禁止責備語氣（「過期」「未完成」「逾期」），且組件只能在 `currentView === "inbox"` 下顯示。
- **§5a 流程鎖定**: 單一任務動作禁止同時觸發「改變視圖 / 搶 Zen 焦點 / 阻斷式 modal」（例外：使用者明確點擊全域 CTA）。
- **§23 同步層確認**: 修改「資料同步 / 雲端寫入 / realtime」前，先確認實際負責的模組（`FirebaseDataProvider` / `SyncWriter` / `personalTaskSync` / Supabase Realtime），再動手。
- **Debug 止損**: 同一路徑失敗 2 次就換方向；連續 3 輪無進展就停下回報已試方案、卡點與建議。

## 5. 管理與分工原則

- 可以自主執行：讀寫 repo、開/分類/更新 Issues、檢視 CI 與部署 log、開分支修 bug 與補測試、提 PR、更新文件。
- 涉及 production 資料、帳務、秘密金鑰輪替、刪除資料、或對外發送通知前，先取得使用者明確同意。
- 詳見 `.cursor/rules/global.mdc`（完整根因表）與 `.cursor/rules/ui-executor.mdc`（批次執行規範）。

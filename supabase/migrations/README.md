# Supabase Migrations 說明

## 命名規範（新增 migration 一律遵守）

新 migration 檔名一律使用 **`0027_` 起算**的四位數字前綴 + 描述性 snake_case 檔名，
例：`0027_add_shared_list_position_index.sql`。

## ⚠️ 歷史重號檔案（禁止修改）

以下檔案存在**前綴重號**，為歷史遺留（Supabase CLI 以檔名排序套用 migration，
重號代表彼此為「同一次部署的先後順序」，並非可安全重複執行的獨立變更）：

| 檔案 | 說明 |
|---|---|
| `0004_beta_users.sql` | beta_users 表建立 |
| `0005_beta_users.sql` | beta_users 後續變更（RPC / RLS 補丁） |
| `0004_task_comments.sql` | task_comments 表建立 |
| `0005_realtime_task_comments.sql` | task_comments realtime publication |

### 紅線

1. **禁止修改既有已套用的 `supabase/migrations/*.sql` 檔案內容。**
   已套用於線上 Supabase 專案，改動會造成本機與線上 schema 漂移。
2. **禁止重新編號 / 重新命名既有 migration。**
   重新編號會讓已記錄於 `supabase_migrations.schema_migrations` 的版本失效。
3. 若需修正既有 migration 的行為，**一律新建 migration**（從 `0027_` 遞增）以
   `alter` / `drop` / `create` 明確宣告變更。
4. 重號前綴的檔案請**保持原樣**，僅視為「已套用、不可再改」。

## 目前最新版本

`0026_rate_limit_buckets.sql` → **下一個新 migration 從 `0027_` 開始**。

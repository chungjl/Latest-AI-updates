# DATABASE.md

当前项目使用 PostgreSQL。schema 来源是 `backend/db.py` 中的 `SCHEMA_SQL`。

## 连接配置

环境变量：

```bash
DATABASE_URL=postgresql://user:password@host:5432/dbname
```

默认值：

```text
postgresql:///latest_ai_updates
```

Docker Compose 中使用：

```text
postgresql://ai_intel:ai_intel@db:5432/ai_intel
```

## 初始化入口

代码入口：

```py
from backend.db import init_db
```

命令：

```bash
python scripts/setup_db.py
```

行为：

1. 执行 `SCHEMA_SQL` 创建表和索引。
2. 从 `sources.json` 导入默认来源。

FastAPI lifespan 会先调用 `ensure_bootstrap()`，它会触发 `init_db()`，并在来源为空时导入默认来源、在 `settings` 缺少 `app_config` 时导入默认配置。多数业务 API 也会调用 `ensure_bootstrap()` 做兜底。

`scripts/setup_db.py` 直接运行时会自动把仓库根目录加入 `sys.path`，因此以下场景都应可用：

```bash
python scripts/setup_db.py
docker compose exec api python scripts/setup_db.py
docker compose -f docker-compose.local.yml exec api python scripts/setup_db.py
```

## 迁移状态

当前没有 Alembic 或其他数据库迁移系统。

`SCHEMA_SQL` 只有 `CREATE TABLE IF NOT EXISTS` 和 `CREATE INDEX IF NOT EXISTS`。这适合首次初始化，不适合处理已有表字段变更。

如果后续改 schema，需要：

- 明确新增/删除/修改字段对已有数据的影响。
- 编写可重复执行的迁移 SQL 或脚本。
- 更新本文档。
- 更新 `docs/TASKS.md` 和 `docs/PROGRESS.md`。

## 表结构

### settings

用途：保存 app config 等键值配置。

主要字段：

- `key TEXT PRIMARY KEY`
- `value JSONB NOT NULL`
- `updated_at TIMESTAMPTZ`

当前使用 key：

- `app_config`

### sources

用途：资讯来源。

主要字段：

- `id BIGSERIAL PRIMARY KEY`
- `name TEXT UNIQUE`
- `url TEXT`
- `type TEXT`
- `kind TEXT DEFAULT 'feed'`
- `enabled BOOLEAN`
- `config JSONB`
- `failure_count INTEGER`
- `last_success_at TIMESTAMPTZ`
- `last_error TEXT`
- `created_at`
- `updated_at`

说明：

- `config` 保存来源额外字段，例如 `link_patterns`、`fetch_options`。
- `kind` 当前支持 `feed` 和 `html_page`。

### articles

用途：文章/资讯条目。

主要字段：

- `id TEXT PRIMARY KEY`
- `source_id BIGINT REFERENCES sources(id) ON DELETE SET NULL`
- `title TEXT`
- `url TEXT UNIQUE`
- `summary TEXT`
- `published_at TIMESTAMPTZ`
- `category TEXT`
- `importance INTEGER`
- `fetched_at TIMESTAMPTZ`
- `raw JSONB`
- `created_at`
- `updated_at`

索引：

- `idx_articles_published`
- `idx_articles_category`
- `idx_articles_source_id`

说明：

- `id` 是 URL lower-case 后 sha256 前 16 位。
- `url` 唯一。
- `raw` 保存归一化后的原始 item。

### refresh_runs

用途：刷新历史记录。

主要字段：

- `id BIGSERIAL PRIMARY KEY`
- `trigger TEXT`
- `started_at TIMESTAMPTZ`
- `finished_at TIMESTAMPTZ`
- `duration_seconds NUMERIC`
- `success BOOLEAN`
- `fetched INTEGER`
- `stored INTEGER`
- `new_items INTEGER`
- `errors JSONB`

### refresh_jobs

用途：后台刷新任务状态。

主要字段：

- `id TEXT PRIMARY KEY`
- `trigger TEXT`
- `status TEXT`
- `started_at TIMESTAMPTZ`
- `finished_at TIMESTAMPTZ`
- `total_sources INTEGER`
- `completed_sources INTEGER`
- `fetched INTEGER`
- `stored INTEGER`
- `new_items INTEGER`
- `errors JSONB`
- `updated_at TIMESTAMPTZ`

索引：

- `idx_refresh_jobs_started`

### refresh_job_sources

用途：后台刷新任务中每个来源的状态。

主要字段：

- `job_id TEXT REFERENCES refresh_jobs(id) ON DELETE CASCADE`
- `source_name TEXT`
- `status TEXT`
- `fetched INTEGER`
- `error TEXT`
- `duration_seconds NUMERIC`
- `updated_at TIMESTAMPTZ`

主键：

- `(job_id, source_name)`

### summaries

用途：文章摘要。

主要字段：

- `article_id TEXT PRIMARY KEY REFERENCES articles(id) ON DELETE CASCADE`
- `one_liner TEXT`
- `why_important TEXT`
- `audience TEXT`
- `provider TEXT DEFAULT 'local'`
- `model TEXT DEFAULT 'rule-based'`
- `created_at`
- `updated_at`

### daily_briefs

用途：每日简报。

主要字段：

- `brief_date DATE PRIMARY KEY`
- `title TEXT`
- `highlights JSONB`
- `generated_at TIMESTAMPTZ`

当前 `brief_date` 使用 UTC date。

### events

用途：事件聚合结果。

主要字段：

- `id TEXT PRIMARY KEY`
- `title TEXT`
- `category TEXT`
- `summary TEXT`
- `source_count INTEGER`
- `article_count INTEGER`
- `importance INTEGER`
- `first_seen_at TIMESTAMPTZ`
- `last_seen_at TIMESTAMPTZ`
- `updated_at TIMESTAMPTZ`

索引：

- `idx_events_last_seen`

### event_articles

用途：事件和文章关联。

主要字段：

- `event_id TEXT REFERENCES events(id) ON DELETE CASCADE`
- `article_id TEXT REFERENCES articles(id) ON DELETE CASCADE`

主键：

- `(event_id, article_id)`

### bookmarks

用途：收藏文章。

主要字段：

- `article_id TEXT PRIMARY KEY REFERENCES articles(id) ON DELETE CASCADE`
- `note TEXT`
- `created_at TIMESTAMPTZ`

### topics

用途：专题追踪。

主要字段：

- `id BIGSERIAL PRIMARY KEY`
- `name TEXT UNIQUE`
- `keywords TEXT[]`
- `enabled BOOLEAN`
- `created_at`
- `updated_at`

## 数据文件

### sources.json

默认来源种子。只在初始化或 sources 表为空时导入。

### app_config.json

默认配置文件。`write_app_config()` 会写该文件，也会写 PostgreSQL `settings`。

当前默认：

```json
{
  "scheduler": {
    "enabled": true,
    "timezone": "Asia/Shanghai",
    "daily_times": ["08:00", "20:00"],
    "run_on_startup": false
  }
}
```

### data/*.json

代码仍兼容以下旧版文件：

- `data/items.json`
- `data/refresh_history.json`
- `data/refresh_status.json`

当前主数据以 PostgreSQL 为准。刷新时仍会写 `data/items.json` 和状态文件，作为兼容和 fallback。

## 数据一致性注意点

- `sources.name` 唯一，`upsert_sources()` 按 name 冲突更新。
- `articles.url` 唯一，`articles.id` 来自 URL hash。
- `upsert_articles()` 遇到已有文章时不会覆盖标题、摘要、分类和重要度，只更新 source、url、published_at/fetched_at 和 updated_at。
- `rebuild_events()` 会先清空 `event_articles` 和 `events`，再按当前文章重建。
- 删除文章会级联删除 summaries、event_articles、bookmarks；source 删除只会把 article source_id 置空。

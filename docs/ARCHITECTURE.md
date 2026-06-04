# ARCHITECTURE.md

## 总体架构

当前系统由后端 API、PostgreSQL、Web 前端和微信小程序组成。

```text
Web Browser
  -> Vite dev server / Nginx static files
  -> /api proxy
  -> FastAPI backend
  -> PostgreSQL

WeChat Mini Program
  -> HTTPS API base
  -> FastAPI backend
  -> PostgreSQL

Scheduler
  -> backend.scheduler
  -> backend.news.refresh_items_job
  -> source fetching
  -> PostgreSQL
```

## 后端分层

### 路由层

`backend/main.py`

- 创建 FastAPI app。
- 注册 CORS。
- 注册可选 API Key 中间件。
- 暴露 `/api/*` 路由。
- app lifespan 中启动和停止刷新调度器。

### 业务编排层

`backend/news.py`

- 加载默认配置和来源。
- 抓取来源条目。
- 解析 RSS/Atom 和 HTML 页面。
- 归一化文章字段。
- 分类和重要度评分。
- 同步刷新和后台刷新。
- 摘要生成。
- 每日简报生成。
- 事件索引重建。
- 搜索、收藏、专题 API 的业务入口。

### 抓取适配层

`backend/fetching.py`

- `httpx` 直接抓取。
- 来源级抓取选项合并。
- 代理 fallback。
- curl fallback。
- 抓取错误格式化。

### 数据访问层

`backend/repository.py`

- settings、sources、articles、refresh_runs、refresh_jobs 等表的 CRUD。
- summary、daily_briefs、events、bookmarks、topics 的读写。
- 事件签名和规则聚合。
- 查询结果转换为前端可消费的 JSON 字段。

### 数据库基础层

`backend/db.py`

- `DATABASE_URL`。
- psycopg 连接。
- JSONB 适配。
- datetime parse/iso 辅助。
- `SCHEMA_SQL` 和 `init_db()`。

### 调度层

`backend/scheduler.py`

- app 启动时创建后台 tick task。
- 按 `app_config` 中的时区和 daily_times 触发刷新。
- 避免同一 scheduled key 重复触发。
- 后台刷新任务只允许同时运行一个。

## Web 前端分层

### 应用入口和状态协调

`src/main.tsx`

- 定义 React app。
- 管理 API payload、筛选、搜索、分页、刷新任务、简报、报告、事件、专题、收藏、来源和设置状态。
- 调用 `/api/*`。
- 根据 `activeView` 渲染不同工作区。

### 组件

`src/components/*`

- `Sidebar`：左侧导航。
- `DashboardHeader`：顶部标题、搜索和刷新按钮。
- `MetricCard`：概览指标。
- `CategoryFilter`：分类筛选。
- `NewsCard`：资讯卡片、收藏、摘要重生成。
- `DailyBriefPanel`：每日简报。
- `ReportView`：侧边栏“查看报告”工作区，基于当前资讯池、今日简报、事件、分类和来源状态生成可阅读报告。
- `EventPanel`：事件列表。
- `TrendPanel`：分类趋势。
- `SourceHealthPanel`：刷新状态和来源健康。
- `TopicPanel`：专题创建和列表。
- `BookmarkPanel`：收藏列表组件，当前主界面更多使用 `NewsCard` 渲染收藏。

### 类型和工具

- `src/types.ts`：API 数据类型。
- `src/utils.ts`：日期、近期判断、数字格式化。
- `src/styles.css`：全局布局和响应式样式。

## 小程序分层

### 全局配置

`miniapp/app.js`

- `globalData.apiBase` 默认指向 `https://claudeinfo.cn/api`。

### API 封装

`miniapp/utils/api.js`

- 基于 `wx.request` 封装后端 API。
- 暴露 items、events、topics、sources、bookmarks、status、config、brief、refresh 等方法。

### 页面

`miniapp/pages/*`

- 首页：资讯列表、搜索、分类、事件和刷新进度。
- 详情：文章详情、摘要、收藏、复制链接。
- 事件详情：事件和关联文章。
- 趋势：趋势统计。
- 专题和专题详情：专题创建和命中文章。
- 频道：来源管理。
- 收藏：收藏文章。
- 设置：定时刷新和简报生成。
- 我的：个人入口和导航。

## 关键调用链

### 应用启动

```text
uvicorn backend.main:app
  -> FastAPI lifespan
  -> ensure_bootstrap()
  -> init_db()
  -> 导入默认 sources 和 app_config
  -> scheduler.start()
  -> scheduler._run() every 60s
```

如果 `app_config.scheduler.run_on_startup` 为 `true`：

```text
lifespan
  -> scheduler.run_refresh(trigger="startup")
  -> news.refresh_items()
```

### 首次 API 访问

多数业务入口都会调用：

```text
ensure_bootstrap()
  -> init_db()
  -> 如果 sources 表为空，从 sources.json 导入
  -> 如果 app_config setting 为空，从 app_config.json 写入 settings
```

### 手动后台刷新

```text
POST /api/refresh/start
  -> scheduler.start_refresh_job()
  -> create task refresh_items_job(job_id)
  -> create_refresh_job()
  -> 并发抓取 enabled sources
  -> upsert_articles()
  -> update_source_health()
  -> update_refresh_job_progress()
  -> record_refresh_history()
  -> rebuild_events()
  -> enrich_summaries_background()
```

前端轮询：

```text
GET /api/refresh/runs/{job_id}
GET /api/items
GET /api/status
GET /api/events
GET /api/topics
GET /api/bookmarks
GET /api/sources
```

### 摘要生成

```text
POST /api/summaries/generate
  -> list_articles_without_summaries()
  -> generate_llm_summary() if API key exists
  -> generate_local_summary() fallback
  -> upsert_summary()
```

### 每日简报

```text
POST /api/brief/generate
  -> list_summaries(10)
  -> 如果摘要不足，先 generate_summaries(20)
  -> upsert_daily_brief(today)
```

当前 `today` 使用 UTC date，而调度默认使用 Asia/Shanghai。后续如日报按北京时间定义，需要明确调整。

### 事件聚合

```text
POST /api/events/rebuild
  -> list_articles(limit)
  -> event_signature(title, category)
  -> DELETE old event_articles/events
  -> INSERT events/event_articles
```

当前事件聚合是规则聚合，不是 embedding 或 LLM 聚类。

## 部署架构

Docker Compose：

```text
db: postgres:16-alpine
api: Dockerfile.api -> uvicorn backend.main:app
web: Dockerfile.web -> Vite build -> nginx
```

Nginx：

```text
/api/ -> http://api:8000
/     -> /usr/share/nginx/html, fallback /index.html
```

## 重要边界

- `backend/db.py` 的 schema 初始化是幂等 create table，不是迁移系统。
- `sources.json` 只会在 sources 表为空时导入；运行后的来源状态以数据库为准。
- Web 前端默认不附带 API Key。
- 小程序默认请求公网域名，和本地 Vite proxy 无关。
- `public/` 静态页面和 `server.py` 是旧版实现，不是当前主线。

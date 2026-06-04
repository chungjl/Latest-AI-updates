# MODULES.md

## 根目录

- `README.md`：项目说明和运行入口。
- `AGENTS.md`：编码代理工作规则。
- `package.json`：Web 前端依赖和脚本。
- `package-lock.json`：npm lock 文件。
- `requirements.txt`：Python 后端依赖。
- `vite.config.ts`：Vite 配置，开发端口 `5178`，启用 `strictPort`，`/api` 代理到 `127.0.0.1:8000`。
- `tsconfig.json`：TypeScript 严格模式配置。
- `index.html`：Vite HTML 入口。
- `sources.json`：默认资讯来源种子。
- `app_config.json`：默认调度配置。
- `docker-compose.yml`：PostgreSQL、API、Web 三容器部署。
- `docker-compose.local.yml`：Windows 本地全栈预览部署，Web 暴露 `8080`，API 暴露 `8000`，PostgreSQL 暴露 `55432`；不用于云端 Ubuntu。
- `Dockerfile.api`：FastAPI 镜像。
- `Dockerfile.web`：Web 构建和 Nginx 镜像。
- `server.py`：旧版 Python 标准库 HTTP 服务和抓取实现，当前主线不优先维护。

## backend

- `backend/main.py`
  - FastAPI app。
  - CORS。
  - API Key 中间件。
  - `/api/*` 路由。
  - lifespan 先执行 `ensure_bootstrap()` 建表和导入默认配置，再启停 scheduler。
- `backend/news.py`
  - 后端业务编排核心。
  - 抓取、解析、归一化、分类、评分、刷新、摘要、简报、事件、搜索、收藏、专题。
  - 读取环境变量控制抓取、摘要和 LLM。
- `backend/repository.py`
  - PostgreSQL 访问层。
  - sources、articles、refresh、summaries、daily_briefs、events、bookmarks、topics 等表读写。
  - 事件聚合规则和搜索 SQL。
- `backend/db.py`
  - 数据库连接和 `SCHEMA_SQL`。
  - JSONB 和 datetime 辅助。
- `backend/fetching.py`
  - 来源抓取策略。
  - 直接 httpx、代理 fallback、curl fallback。
- `backend/scheduler.py`
  - 定时刷新循环。
  - 后台刷新任务管理。
- `backend/__init__.py`
  - Python package 标记。

## src

- `src/main.tsx`
  - React app 主入口。
  - 当前也是页面状态协调中心。
  - 负责调用 API、轮询刷新任务、管理筛选、分页、收藏、专题、来源、报告和设置。
- `src/types.ts`
  - Web 前端使用的 API 类型。
- `src/utils.ts`
  - 日期和数字格式化、近期判断。
- `src/styles.css`
  - Web 全局 UI 样式和响应式规则。

## src/components

- `DashboardHeader.tsx`
  - 页面顶部标题、说明、搜索框和刷新按钮。
- `Sidebar.tsx`
  - 左侧导航、收起状态、概览提示和查看报告入口。
- `MetricCard.tsx`
  - 顶部指标卡。
- `CategoryFilter.tsx`
  - 分类筛选按钮组。
- `NewsCard.tsx`
  - 单条资讯卡片，支持收藏和摘要重生成。
- `DailyBriefPanel.tsx`
  - 今日简报和生成入口。
- `ReportView.tsx`
  - 侧边栏“查看报告”视图，汇总当前资讯池、每日简报、事件、分类、来源状态和高价值资讯。
- `EventPanel.tsx`
  - 事件列表。
- `TrendPanel.tsx`
  - 分类趋势展示。
- `SourceHealthPanel.tsx`
  - 系统刷新状态、来源健康和调度开关。
- `TopicPanel.tsx`
  - 专题列表和新建专题表单。
- `BookmarkPanel.tsx`
  - 收藏列表组件。

## miniapp

- `miniapp/README.md`
  - 小程序打开方式、默认接口和页面说明。
- `miniapp/app.js`
  - 全局 API base。
- `miniapp/app.json`
  - 页面列表、窗口和 tabBar 配置。
- `miniapp/app.wxss`
  - 全局样式。
- `miniapp/utils/api.js`
  - 小程序 API 请求封装。
- `miniapp/pages/index`
  - 首页，包含资讯列表、搜索、分类、事件、刷新进度和分页。
- `miniapp/pages/detail`
  - 文章详情。
- `miniapp/pages/eventDetail`
  - 事件详情和关联文章。
- `miniapp/pages/trends`
  - 趋势页。
- `miniapp/pages/topics`
  - 专题页和创建专题。
- `miniapp/pages/topicDetail`
  - 专题命中文章。
- `miniapp/pages/channels`
  - 来源启用/停用和健康状态。
- `miniapp/pages/bookmarks`
  - 收藏页。
- `miniapp/pages/settings`
  - 调度开关、简报生成和刷新历史。
- `miniapp/pages/me`
  - 我的页面和入口导航。

## public

- `public/index.html`
  - 旧版静态页面入口。
- `public/app.js`
  - 旧版原生 JS 前端逻辑。
- `public/styles.css`
  - 旧版静态样式。
- `public/favicon.svg`
  - favicon。

当前主线 Web 入口是根目录 `index.html` + `src/main.tsx`。`public/` 保留为历史/兼容文件。

## scripts

- `scripts/setup_db.py`
  - 调用 `init_db()`。
  - 从 `sources.json` 导入默认来源。
  - 直接运行时会把仓库根目录加入 `sys.path`，避免 Windows、容器内和普通命令下找不到 `backend` 包。

- `scripts/deploy_server.sh`
  - 部署脚本。具体行为需在使用前阅读脚本内容并确认服务器环境。

## deploy

- `deploy/nginx.conf`
  - Nginx 生产配置。
  - `/api/` 反代到 Docker Compose 内的 `api:8000`。
  - 其他路径 fallback 到 `index.html`。

## 生成/运行时文件

代码中兼容以下运行时文件：

- `data/items.json`
- `data/refresh_history.json`
- `data/refresh_status.json`

当前主数据以 PostgreSQL 为准，这些文件主要是旧版兼容和刷新状态 fallback。

# DECISIONS.md

本文记录当前仓库代码中已经体现出来的技术决策。只基于当前文件内容总结；无法确认的内容标记为“待确认”。

## 项目形态

- 项目是 AI 资讯情报看板，而不是通用 CMS、通用 RSS 平台或多租户 SaaS。
- 当前同时维护 Web 前端和微信小程序，两者共享同一套 FastAPI 后端。
- `server.py` 和 `public/` 是旧版兼容/历史实现，当前主线是 `backend/` + `src/` + `miniapp/`。

## 后端技术栈

- 选择 FastAPI 暴露 HTTP API。
- 使用 Uvicorn 运行 ASGI app。
- 使用 `httpx.AsyncClient` 做异步抓取。
- 使用 `feedparser` 解析 RSS/Atom。
- 使用 BeautifulSoup 解析 HTML 和清理文本。
- 使用 psycopg 直接访问 PostgreSQL，不使用 ORM。

原因推断：

- 当前业务规则较直接，直接 SQL 和轻量 repository 足够。
- 抓取 IO 密集，异步 httpx 能控制并发和超时。

## 数据库设计

- 使用 PostgreSQL。
- 通过 `SCHEMA_SQL` 做幂等建表。
- 当前没有迁移系统。
- JSONB 用于设置、来源扩展配置、刷新错误、原始文章、简报 highlights 等灵活结构。

影响：

- 首次部署简单。
- 后续 schema 变更需要额外迁移策略。

## 来源抓取策略

- 默认来源写在 `sources.json`。
- 运行后来源状态进入 `sources` 表。
- 支持 `feed` 和 `html_page` 两种来源。
- 特殊来源可通过 `fetch_options` 配置超时、代理 fallback、curl fallback。

当前代码内置特殊来源：

- Hugging Face Blog：代理 fallback。
- Hacker News: AI：代理 fallback。
- Google DeepMind Blog：较长超时。
- MIT News AI：403 时 curl fallback。

## 摘要策略

- 未配置 LLM Key 时使用本地规则摘要。
- 配置 `AI_INTEL_LLM_API_KEY` 或 `OPENAI_API_KEY` 后，使用 OpenAI-compatible `/chat/completions`。
- LLM 返回要求为 JSON object，字段为 `one_liner`、`why_important`、`audience`。
- LLM 失败时 fallback 到本地规则。

影响：

- 本地开发无需外部模型即可运行。
- 生产质量可通过配置 LLM 提升。
- 当前没有队列系统，摘要并发由环境变量控制。

## 事件聚合策略

- 当前事件聚合使用规则签名：
  - 标题提取英文/数字词。
  - 移除 stop words。
  - 结合 category。
  - sha256 后取前 16 位作为 event id。
- 重建事件时会清空旧事件和关联表。

影响：

- 实现简单，可解释。
- 同义标题、中文标题和跨语言聚类能力有限。
- 后续如改 embedding/LLM 聚类，需要保留迁移或重建策略。

## 刷新策略

- 同步刷新接口保留：`GET/POST /api/refresh`。
- Web 主流程使用后台刷新：`POST /api/refresh/start` + 轮询 job。
- 后台刷新任务同一时间只允许一个。
- app lifespan 会先执行 `ensure_bootstrap()`，确保全新数据库已建表、默认来源和默认配置已导入，再启动 scheduler。
- 定时刷新由 app lifespan 启动 scheduler，在进程内每 60 秒 tick。

影响：

- 部署简单，不依赖 Celery/Redis。
- 多 API 实例部署时会有多实例重复调度风险；当前没有分布式锁。

## 鉴权策略

- 默认无鉴权，适合本地或受保护网络。
- 可通过 `AI_INTEL_API_KEY` 为 `/api/*` 增加简单 API Key。
- `/api/health` 例外。

影响：

- 易于本地开发。
- 不是完整登录和权限系统。
- Web 和小程序不会自动附带 API Key，因此公网部署需要额外访问控制。

## Web 前端决策

- 使用 React + TypeScript + Vite。
- 状态集中在 `src/main.tsx`，组件主要做展示和交互。
- 使用相对路径 `/api`，开发环境靠 Vite proxy，生产靠 Nginx reverse proxy。
- 使用普通 CSS，不引入 UI 框架。
- 图标使用 `lucide-react`。
- 侧边栏“查看报告”视图在 Web 前端根据现有 `/api/items`、`/api/brief/today`、`/api/events`、`/api/sources` 和 `/api/status` 数据派生，不新增后端 API 或数据库字段。
- Vite 本地开发端口固定为 `5178`，并通过 `strictPort` 避免端口被占用时自动漂移到其他应用；Docker/Nginx 本地全栈预览端口仍为 `8080`。

影响：

- 开发成本低。
- `src/main.tsx` 已经较大，后续复杂迭代可以考虑拆 hook 或 API client。
- 报告视图当前是前端聚合视图，不是可持久化的历史报告系统。

## 小程序决策

- 使用微信原生小程序，不使用 Taro/uni-app 等跨端框架。
- API base 写在 `miniapp/app.js`。
- 请求封装集中在 `miniapp/utils/api.js`。

影响：

- 小程序结构简单。
- API 变更需要手工同步 Web 和小程序两端。

## 部署决策

- Docker Compose 管理 db、api、web。
- Web 容器先 Node build，再 Nginx serve。
- Nginx 反代 `/api/` 到 `api:8000`。
- API 启动时会通过 `ensure_bootstrap()` 做基础建表和默认配置导入，部署后仍建议执行 `python scripts/setup_db.py` 显式导入/更新默认来源。
- 云端 Ubuntu 使用 `docker-compose.yml`，Web 暴露到 80。
- Windows 本地全栈预览使用 `docker-compose.local.yml`，Web 暴露到 8080，API 暴露到 8000，PostgreSQL 暴露到 55432；这样本地端口策略不会影响云端部署文件。

## 当前风险

- 无自动化测试。
- 无数据库迁移系统。
- 调度器是进程内实现，多实例部署可能重复刷新。
- API 请求体缺少 Pydantic schema 校验。
- 事件聚合和摘要质量依赖规则或外部 LLM，需持续验证。
- UTC date 和 Asia/Shanghai 调度同时存在，日报日期口径需要确认。

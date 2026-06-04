# PROJECT_OVERVIEW.md

## 项目用途

`Latest-AI-updates` 是一个 AI 资讯情报看板，用于从 RSS/Atom/官方网页等来源抓取 AI 行业动态，并在 Web 前端和微信小程序中展示。

当前项目重点是：

- 多来源资讯抓取和去重
- 中文分类、重要度评分和来源健康状态
- 文章摘要、每日简报、侧边栏情报报告、事件聚合
- 搜索、收藏、专题追踪
- 定时刷新和刷新进度展示
- Docker Compose 部署

## 当前核心能力

- FastAPI 后端提供 `/api/*` 接口。
- PostgreSQL 存储来源、文章、刷新记录、刷新任务、摘要、日报、事件、收藏和专题。
- `sources.json` 提供默认来源种子。
- `app_config.json` 提供默认定时刷新配置。
- 后端支持每天定时刷新，默认北京时间 `08:00` 和 `20:00`。
- 支持同步刷新 `/api/refresh` 和后台刷新任务 `/api/refresh/start`。
- 抓取支持 RSS/Atom 和部分 HTML 页面链接解析。
- 对特殊来源支持代理 fallback、curl fallback 和自定义超时。
- 摘要默认使用本地规则生成；配置 LLM API Key 后可走 OpenAI-compatible Chat Completions。
- 事件聚合当前基于标题关键词签名和分类做规则分组。
- Web 前端是 React 仪表盘，包含今日简报、查看报告、趋势、渠道、专题、收藏和设置视图。
- 微信小程序使用同一套后端 API，包含首页、详情、事件详情、趋势、专题、频道、收藏、设置和我的页面。
- 生产部署模板使用 `docker-compose.yml`，Web 容器通过 Nginx 反代 `/api/` 到 API 容器。
- Windows 本地全栈预览使用 `docker-compose.local.yml`，Web/Nginx 暴露到 `8080`，API 暴露到 `8000`，PostgreSQL 暴露到 `55432`，不影响云端 Ubuntu 的 `docker-compose.yml`。

## 技术栈

- 后端：Python、FastAPI、Uvicorn、httpx、feedparser、BeautifulSoup、psycopg
- 数据库：PostgreSQL
- Web：React 19、TypeScript、Vite、lucide-react、普通 CSS
- 小程序：微信原生小程序
- 部署：Docker Compose、Nginx

## 主要入口

- 后端入口：`backend/main.py`
- 业务编排：`backend/news.py`
- 数据库 schema：`backend/db.py`
- Web 入口：`src/main.tsx`
- Web 样式：`src/styles.css`
- 小程序入口：`miniapp/app.js`
- 小程序 API 封装：`miniapp/utils/api.js`
- 默认来源：`sources.json`
- 默认配置：`app_config.json`
- 生产 Compose：`docker-compose.yml`
- 本地 Compose：`docker-compose.local.yml`
- 旧版兼容入口：`server.py`、`public/`

## 本地运行摘要

后端依赖：

```bash
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
```

前端依赖：

```bash
npm install
```

启动后端：

```bash
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

启动 Web：

```bash
npm run dev
```

默认 Web 地址：

```text
http://127.0.0.1:5178
```

## 文档索引

- `AGENTS.md`：编码代理工作规则。
- `docs/ARCHITECTURE.md`：架构和关键调用链。
- `docs/MODULES.md`：目录和模块职责。
- `docs/API.md`：HTTP API 和鉴权规则。
- `docs/DATABASE.md`：PostgreSQL schema 和数据文件。
- `docs/SETUP.md`：安装、启动和环境变量。
- `docs/WINDOWS_SETUP.md`：Windows 本地开发和 Docker/PostgreSQL 适配。
- `docs/TESTING.md`：验证方式和测试缺口。
- `docs/DECISIONS.md`：当前技术决策。
- `docs/PACKAGING.md`：Docker、Nginx、小程序发布。
- `docs/PLAN.md`：产品边界和后续计划。
- `docs/TASKS.md`：后续任务清单。
- `docs/PROGRESS.md`：当前状态快照。
- `docs/IMPLEMENTATION_PROMPTS.md`：后续迭代提示词模板。

## 当前边界

- 当前没有数据库迁移系统。
- 当前没有自动化测试脚本。
- 当前没有登录页、多用户账号体系或权限模型。
- `AI_INTEL_API_KEY` 是可选 API Key 保护，不等同于完整登录系统。
- `server.py` 和 `public/` 属于旧版兼容/历史实现，后续主线优先维护 `backend/`、`src/` 和 `miniapp/`。

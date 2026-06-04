# PROGRESS.md

本文是当前项目状态快照，供后续 Codex 会话快速接手。历史聊天记录不作为依据。

## 当前状态

- 已梳理当前仓库结构和参考项目 `D:\code\StackMemo` 的文档组织方式。
- 已新增 `AGENTS.md`，用于约束后续编码代理工作流程。
- 已新增 `docs/` 文档体系，覆盖项目概览、架构、模块、API、数据库、启动、测试、技术决策、部署、计划、任务和实现提示词。
- 已补充 Windows 适配说明：推荐 Windows 原生运行 Python/Vite，Docker 单独运行 PostgreSQL；或使用 Docker Compose 全量运行。该说明只用于本地开发，云端 Ubuntu 部署仍按 Linux/Docker Compose 文档执行。
- 已新增 `docker-compose.local.yml`，本地 Web/Nginx 暴露 `8080`，API 暴露 `8000`，PostgreSQL 暴露 `55432`，不影响云端 `docker-compose.yml`。
- 已修复全新 PostgreSQL 下 API 容器启动顺序问题：FastAPI lifespan 现在先执行 `ensure_bootstrap()` 建表和导入默认配置，再启动 scheduler，避免 `settings` 表不存在导致容器反复重启。
- 已修复 `scripts/setup_db.py` 直接运行时找不到 `backend` 包的问题，脚本现在会把仓库根目录加入 `sys.path`。
- 已完成 Windows 本地 Docker 全栈部署验证：`docker-compose.local.yml` 构建并启动成功，`/api/health` 200，Nginx 反代 `/api/health` 200，刷新 12 个来源完成，抓取 229 条，入库 226 条，`/api/items` 返回 226 条。

## 已确认的项目事实

- 主后端是 `backend/main.py` + `backend/news.py` + `backend/repository.py`。
- 主 Web 前端是 `src/main.tsx` + `src/components/*`。
- 微信小程序在 `miniapp/`，请求封装在 `miniapp/utils/api.js`。
- PostgreSQL schema 在 `backend/db.py`。
- 默认来源在 `sources.json`。
- 默认调度配置在 `app_config.json`。
- Docker Compose 包含 `db`、`api`、`web`。
- `server.py` 和 `public/` 是旧版兼容/历史入口。

## 当前可用能力

- 后端 API。
- 来源抓取。
- PostgreSQL 存储。
- 定时刷新。
- 后台刷新任务和进度。
- 摘要和每日简报。
- 事件聚合。
- 搜索、收藏、专题。
- Web 仪表盘和侧边栏情报报告视图。
- 微信小程序。
- Docker Compose 部署模板。

## 已知问题和风险

- 当前没有自动化测试脚本。
- 当前没有数据库迁移系统。
- API 请求体大多直接使用 `dict`，校验不足。
- Web 前端状态集中在 `src/main.tsx`，后续复杂功能可能需要拆分 API client 和 hooks。
- 进程内 scheduler 不适合多 API 实例同时运行，可能重复触发定时刷新。
- 每日简报使用 UTC date，调度默认 Asia/Shanghai，日期口径需要确认。
- `AI_INTEL_API_KEY` 不等同完整登录系统，且 Web/小程序不会自动附带 API Key。
- `server.py` 和 `public/` 的长期定位待确认。

## 最近文档更新

本次补充：

- Web 侧边栏“查看报告”视图已同步到 `README.md`、`docs/PROJECT_OVERVIEW.md`、`docs/ARCHITECTURE.md`、`docs/MODULES.md`、`docs/PLAN.md`、`docs/TASKS.md` 和 `docs/TESTING.md`。
- Vite 本地开发端口 `5178`、严格端口行为和 Docker/Nginx `8080` 不变已同步到 `README.md`、`docs/SETUP.md`、`docs/WINDOWS_SETUP.md`、`docs/MODULES.md`、`docs/DECISIONS.md` 和 `docs/TESTING.md`。
- 报告视图复用现有 API、不新增后端 API 或数据库字段的技术取舍已记录到 `docs/DECISIONS.md`。

本次新增：

- `AGENTS.md`
- `docs/PROJECT_OVERVIEW.md`
- `docs/ARCHITECTURE.md`
- `docs/MODULES.md`
- `docs/API.md`
- `docs/DATABASE.md`
- `docs/SETUP.md`
- `docs/WINDOWS_SETUP.md`
- `docs/TESTING.md`
- `docs/DECISIONS.md`
- `docs/PACKAGING.md`
- `docs/PLAN.md`
- `docs/TASKS.md`
- `docs/PROGRESS.md`
- `docs/IMPLEMENTATION_PROMPTS.md`

并在 `README.md` 补充开发文档索引。

## 最近代码修复和功能补充

- `src/components/ReportView.tsx`
  - 新增 Web 端“查看报告”工作区。
  - 基于当前资讯池、今日简报、事件聚合、分类热度、来源状态和高价值资讯生成可阅读报告，并支持复制报告文本。
- `src/components/Sidebar.tsx`、`src/main.tsx`、`src/styles.css`
  - 侧边栏底部“查看报告”按钮接入 `report` 视图。
  - 增加报告页布局、指标、响应式样式和报告生成入口。
- `vite.config.ts`、`package.json`
  - 将 Vite 本地开发端口从 `5173` 调整为 `5178`，并启用严格端口，避免误连到其他占用 `5173` 的应用。
  - Docker/Nginx 本地全栈预览端口仍为 `8080`。

- `backend/main.py`
  - 在 lifespan 开始时调用 `ensure_bootstrap()`。
  - 解决全新数据库启动时读取 `settings` 表失败的问题。
- `scripts/setup_db.py`
  - 直接运行脚本时自动补充仓库根目录到 `sys.path`。
  - 解决 Windows、本地容器和普通命令 `python scripts/setup_db.py` 下导入 `backend` 失败的问题。
- `docker-compose.local.yml`
  - 新增本地全栈预览 Compose 文件。
  - 不影响云端 Ubuntu 使用的 `docker-compose.yml`。

## 建议下一步

1. 运行 `docs/TESTING.md` 中的基础验证命令。
2. 优先补后端纯函数和 API 测试。
3. 明确数据库迁移策略。
4. 确认 `server.py` / `public/` 是否保留。
5. 选择一个 P1 产品闭环任务开始迭代，例如 Web 内事件详情或专题详情。

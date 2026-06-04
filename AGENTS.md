# AGENTS.md

本文件约束 Codex / Claude Code / 其他编码代理在 `Latest-AI-updates` 仓库中的工作方式。

目标是让后续迭代可以基于当前仓库事实继续推进，不依赖历史聊天记录，不把项目扩展到未经确认的方向。

---

## 0. 适用范围与优先级

本文件适用于整个仓库。

优先级如下：

1. 用户在当前会话中的明确要求
2. 本文件 `AGENTS.md`
3. `docs/` 目录下的项目文档
4. 当前代码实现
5. 历史聊天记录或代理自行推断

如果文档和代码冲突：

- 以当前代码为准。
- 不要擅自按旧文档改代码。
- 本次任务中如发现偏差，应同步更新相关文档。

不要依赖历史聊天记录作为项目事实来源。项目事实应来自当前仓库代码和文档。

---

## 1. 项目定位

项目名可写作 `Latest-AI-updates`，产品侧名称当前主要是 `AI 每日情报` / `AI Intel`。

这是一个 AI 资讯情报看板，当前包含：

- FastAPI 后端
- PostgreSQL 数据存储
- Vite + React + TypeScript Web 前端
- 微信原生小程序
- Docker Compose + Nginx 部署模板
- 一个旧版 `server.py` + `public/` 静态实现，作为兼容/历史入口存在

当前主线是个人或小团队使用的 AI 资讯聚合、摘要、事件聚类、专题追踪和收藏系统。

除非用户明确要求，不要把它扩展成以下类型：

- 多租户 SaaS
- 账号/组织/权限平台
- 通用 RSS 平台
- 大型爬虫系统
- 新闻 CMS
- 复杂数据分析平台
- 自建推送和商业化订阅系统

设计和实现应优先保持实用、可部署、低维护成本。

---

## 2. 快捷口令约定

用户后续可能只发送很短的指令。编码代理必须根据本文件自动理解流程。

### 2.1 “按 AGENTS.md 执行，开始下一阶段”

含义：

1. 先阅读 `docs/PROJECT_OVERVIEW.md`、`docs/PROGRESS.md` 和 `docs/TASKS.md`。
2. 按任务影响范围补充阅读对应文档和源码。
3. 判断当前最合理的下一阶段任务。
4. 输出项目理解、任务范围和修改计划。
5. 任务明确时开始实现。
6. 完成后运行验证并更新相关文档。

### 2.2 “按 AGENTS.md 执行，完成 XXX”

含义：

1. 先阅读核心文档。
2. 阅读与 XXX 相关的源码和文档。
3. 只完成 XXX，不顺手做无关重构。
4. 完成后更新相关文档并运行验证。

### 2.3 “按 AGENTS.md 收尾”

含义：

1. 检查当前改动。
2. 运行必要验证命令。
3. 更新 `docs/PROGRESS.md`。
4. 更新 `docs/TASKS.md`。
5. 如有新技术决策，更新 `docs/DECISIONS.md`。
6. 如接口、数据库、启动、部署、小程序或测试方式变化，同步更新对应文档。
7. 输出改动摘要、验证结果、风险和下一步建议。

### 2.4 “按 AGENTS.md 做审查”

含义：

1. 默认不改代码，除非用户明确要求。
2. 阅读相关代码和文档。
3. 检查实现是否符合项目定位、架构、数据库、API、前端、小程序和部署约束。
4. 输出问题清单、严重程度、修改建议。
5. 不要编造不存在的问题。

---

## 3. 开始任务前必须做什么

开始任何实质修改前，必须先读取最小核心文档：

- `docs/PROJECT_OVERVIEW.md`
- `docs/PROGRESS.md`
- `docs/TASKS.md`

随后按任务影响范围补充阅读对应文档：

- 架构、模块职责、目录结构：`docs/ARCHITECTURE.md`、`docs/MODULES.md`
- HTTP API、鉴权、客户端调用：`docs/API.md`
- PostgreSQL schema、数据文件、迁移：`docs/DATABASE.md`
- 启动、依赖、环境变量：`docs/SETUP.md`
- Windows 本地开发、Docker Desktop、PowerShell、PostgreSQL 连接：`docs/WINDOWS_SETUP.md`
- 验证方式、测试缺口：`docs/TESTING.md`
- 技术取舍：`docs/DECISIONS.md`
- Docker、Nginx、发布、小程序上线：`docs/PACKAGING.md`
- 后续计划：`docs/PLAN.md`

涉及具体模块时，还必须阅读对应源码，而不是只看文档。

正式改代码前，先说明：

1. 当前项目理解
2. 本次任务目标
3. 预计影响范围
4. 修改计划
5. 不确定点或风险

如果任务范围很小且已经清晰，可以简短说明后直接实现。

出现以下情况，必须先说明并等待用户确认：

- 删除大量代码
- 替换核心技术栈
- 引入大型依赖
- 改变数据库 schema 且可能影响已有数据
- 改变鉴权方式或公网暴露方式
- 改变微信小程序接口域名或页面结构
- 改变 Docker/Nginx 部署入口
- 用户需求和项目定位明显冲突

---

## 4. 修改原则

### 4.1 控制影响范围

每次修改尽量小步推进。不要顺手做无关重构、无关 UI 调整、无关依赖升级、无关目录迁移。

### 4.2 遵守现有分层

后端主线：

- `backend/main.py`：FastAPI 路由和中间件
- `backend/news.py`：抓取、摘要、简报、事件、专题、收藏等业务编排
- `backend/repository.py`：PostgreSQL 读写
- `backend/db.py`：连接、schema 初始化和时间/JSON 辅助
- `backend/fetching.py`：HTTP 抓取、代理和 curl fallback
- `backend/scheduler.py`：定时刷新和后台刷新任务

Web 前端主线：

- `src/main.tsx`：React 应用入口和页面状态协调
- `src/components/*`：展示组件和交互组件
- `src/types.ts`：前端 API 类型
- `src/utils.ts`：格式化等轻量工具

小程序主线：

- `miniapp/app.js`：API base
- `miniapp/utils/api.js`：请求封装
- `miniapp/pages/*`：页面逻辑和视图

不要把数据库写入逻辑散落到路由层；不要让组件层直接承担新的复杂业务规则；不要让小程序和 Web 前端出现无法解释的 API 差异。

### 4.3 不要破坏用户已有改动

不要删除用户或其他代理已有改动，除非用户明确要求。

禁止使用以下命令回滚用户改动：

```bash
git reset --hard
git checkout --
git clean -fd
```

除非用户明确要求，并且已经说明影响范围。

### 4.4 不要编造项目能力

当前仓库没有的能力，不要在代码或文档中写成已经存在。

无法从代码确认的信息写：

```text
待确认
```

不要猜测。

---

## 5. 技术边界

当前技术栈：

- 后端：FastAPI、Uvicorn、httpx、feedparser、BeautifulSoup、psycopg
- 数据库：PostgreSQL
- Web：React 19、TypeScript、Vite、lucide-react、普通 CSS
- 小程序：微信原生小程序
- 部署：Docker Compose、Nginx

当前没有：

- 自动化测试框架
- Alembic 或其他数据库迁移系统
- ORM
- 前端状态管理库
- 登录页面或多用户账号体系
- CI 配置

如需补齐这些能力，必须先说明必要性、影响范围和迁移策略。

---

## 6. 数据和接口约束

### 6.1 数据库

`backend/db.py` 中的 `SCHEMA_SQL` 是当前 schema 来源。`ensure_bootstrap()` 会调用 `init_db()` 创建表，并在来源为空时从 `sources.json` 导入默认来源。

当前没有迁移系统。修改 schema 时必须：

1. 考虑已有 PostgreSQL 数据兼容。
2. 考虑 Docker Compose 初始化和本地默认库名差异。
3. 更新 `docs/DATABASE.md`。
4. 必要时提供可重复执行的迁移脚本或手工 SQL。

### 6.2 API

所有主接口集中在 `backend/main.py`。新增、删除或改动接口时必须同步更新：

- `docs/API.md`
- `src/types.ts`
- `miniapp/utils/api.js`
- 受影响的 Web 组件或小程序页面

### 6.3 鉴权和公网暴露

`AI_INTEL_API_KEY` 只保护 `/api/*`，且 `/api/health` 例外。当前 Web 前端不会自动附带 API Key。

不要把长期 API Key 写入浏览器代码或小程序代码。公网部署优先用 Nginx、VPN、登录态或其他外部访问控制保护页面和 API。

### 6.4 抓取来源

默认来源在 `sources.json`。运行后来源会写入 PostgreSQL `sources` 表。

新增来源时优先通过 API 或 `sources.json`，并注意：

- `kind` 默认为 `feed`
- HTML 页面来源使用 `kind: "html_page"` 和 `link_patterns`
- 特殊网络情况使用 `fetch_options`
- 来源类型应保持中文枚举习惯，例如 `官方来源`、`媒体/博客`、`研究/高校`、`研究/论文`、`社区`

---

## 7. 前端和小程序约束

Web 前端通过 Vite dev server proxy 访问 `/api`，生产环境通过 Nginx 反代 `/api/` 到后端。

小程序默认 API 域名在：

```text
miniapp/app.js
```

正式上线前必须在微信小程序后台配置 request 合法域名。修改 API 路径后要同时检查 Web 和小程序，不要只改一端。

UI 改动应保持当前仪表盘风格，不要引入大型 UI 组件库，除非用户明确要求并记录到 `docs/DECISIONS.md`。

---

## 8. 文档更新规则

功能完成、状态变化或风险变化时，更新：

- `docs/PROGRESS.md`

后续任务变化、任务完成、优先级变化时，更新：

- `docs/TASKS.md`

出现新的技术决策时，更新：

- `docs/DECISIONS.md`

按影响范围更新：

- API 变化：`docs/API.md`
- 数据库变化：`docs/DATABASE.md`
- 架构和模块变化：`docs/ARCHITECTURE.md`、`docs/MODULES.md`
- 启动和依赖变化：`docs/SETUP.md`
- 部署和打包变化：`docs/PACKAGING.md`
- 测试和验证变化：`docs/TESTING.md`
- 产品边界和路线变化：`docs/PLAN.md`

文档必须反映当前仓库真实状态。

---

## 9. 验证要求

代码变更后根据影响范围运行验证。

前端源码、类型、Vite 配置或依赖变化：

```bash
npm run build
```

后端 Python 代码变化，至少运行：

```bash
python -m compileall backend scripts server.py
```

如果本地有 PostgreSQL 并且改动涉及数据库或业务 API，继续运行：

```bash
python scripts/setup_db.py
uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Docker 或 Nginx 变化：

```bash
docker compose config
```

小程序变化需要在微信开发者工具中手工验证；当前仓库没有小程序自动化测试。

当前仓库没有自动化测试脚本。不要把没有运行的命令写成已通过。

---

## 10. 默认工作闭环

编码代理每次任务都应遵循：

```text
读最小必要文档
-> 看代码
-> 说明理解和计划
-> 小步修改
-> 运行验证
-> 更新文档
-> 总结结果
```

用户不需要每次重复说明。

---

## 11. 最终回复格式

完成任务后，最终回复应包含：

```text
改动范围：
- ...

涉及文件：
- ...

验证方式：
- 命令：
- 结果：

文档更新：
- ...

风险或遗留问题：
- ...

建议下一步：
- ...
```

如果没有某类内容，明确写“无”。

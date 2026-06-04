# AI 每日情报

一个本地运行的 AI 资讯看板。后端使用 FastAPI，前端使用 Vite + React + TypeScript。它会从 `sources.json` 里的 RSS/Atom/官方页面来源抓取条目，按关键词分类、去重、保留来源链接，并在 Web 页面里展示；Web 侧边栏提供“查看报告”入口，用当前资讯池、每日简报、事件、分类和来源状态生成情报报告。

## 运行

安装后端依赖：

```bash
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
```

安装前端依赖：

```bash
npm install
```

启动后端：

```bash
. .venv/bin/activate
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

启动前端：

```bash
npm run dev
```

默认 Vite 开发地址是：

```text
http://127.0.0.1:5178
```

`npm run dev` 使用严格端口。如果 `5178` 被占用会直接报错，避免误打开其他应用。Docker 本地全栈预览仍使用 `8080`。

Windows PowerShell 推荐先看：

```text
docs/WINDOWS_SETUP.md
```

最省心的 Windows 本地方式是：Windows 原生运行 Python/Vite，PostgreSQL 用 Docker 单独跑，并显式设置：

```powershell
$env:DATABASE_URL="postgresql://ai_intel:ai_intel@127.0.0.1:5432/latest_ai_updates"
```

如果要在 Windows 本地直接用容器看完整效果：

```powershell
docker compose -f docker-compose.local.yml up -d --build
docker compose -f docker-compose.local.yml exec api python scripts/setup_db.py
```

然后打开：

```text
http://127.0.0.1:8080/
```

前端开发模式打开：

```text
http://127.0.0.1:5178
```

如果在虚拟机里运行、从宿主机 Windows 访问：

```text
http://192.168.68.129:5178
```

第一次打开后点击“刷新来源”。也可以直接访问：

```text
http://127.0.0.1:8000/api/refresh
```

## 数据位置

- 默认来源种子：`sources.json`
- PostgreSQL 数据库：默认 `latest_ai_updates`
- 旧版抓取结果兼容文件：`data/items.json`
- 后端入口：`backend/main.py`
- 前端入口：`src/main.tsx`

## 添加来源

初始化阶段会从 `sources.json` 导入来源。产品运行后可以用 API 添加来源：

```json
{
  "name": "Example AI Blog",
  "url": "https://example.com/feed.xml",
  "type": "官方来源",
  "enabled": true
}
```

`type` 可以用：

- `官方来源`
- `媒体/博客`
- `研究/高校`
- `研究/论文`
- `社区`

## 当前能力

- RSS/Atom/官方 HTML 页面自动抓取
- 每天定时自动刷新，默认北京时间 08:00 和 20:00
- 刷新状态和刷新历史 API
- PostgreSQL 存储来源、文章、刷新记录、摘要和日报
- 事件聚合，把同一主题的多来源报道合并成事件
- 搜索、收藏、专题追踪 API
- 可选 API Key 保护
- Docker Compose 部署模板
- 来源新增/更新/禁用 API
- 本地规则摘要和每日简报生成
- Web 侧边栏“查看报告”，支持汇总高价值信号、事件、分类、来源状态并复制报告文本
- 按链接去重
- 中文分类标签
- 重要度粗评分
- 来源类型和原文链接
- 搜索和分类筛选

## 开发文档

本仓库已按后续迭代需要补充开发文档：

- `AGENTS.md`：编码代理工作规则和收尾要求
- `docs/PROJECT_OVERVIEW.md`：项目概览和当前边界
- `docs/ARCHITECTURE.md`：架构和关键调用链
- `docs/MODULES.md`：模块职责
- `docs/API.md`：HTTP API
- `docs/DATABASE.md`：PostgreSQL schema 和数据文件
- `docs/SETUP.md`：安装、启动和环境变量
- `docs/WINDOWS_SETUP.md`：Windows 本地开发和 Docker/PostgreSQL 适配
- `docs/TESTING.md`：验证方式和测试缺口
- `docs/DECISIONS.md`：当前技术决策
- `docs/PACKAGING.md`：Docker、Nginx 和小程序发布
- `docs/PLAN.md`、`docs/TASKS.md`、`docs/PROGRESS.md`：计划、任务和状态快照
- `docs/IMPLEMENTATION_PROMPTS.md`：后续迭代提示词模板

后续让编码代理接手时，可以直接说：

```text
按 AGENTS.md 执行，开始下一阶段
```

## 定时刷新

默认配置在 `app_config.json`：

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

状态接口：

```text
GET /api/status
```

## 初始化 PostgreSQL

本地开发默认使用当前系统用户连接数据库：

```bash
sudo -u postgres createuser zhong
sudo -u postgres createdb latest_ai_updates -O zhong
. .venv/bin/activate
python scripts/setup_db.py
```

如果云服务器上用自定义连接串，设置：

```bash
export DATABASE_URL="postgresql://user:password@127.0.0.1:5432/latest_ai_updates"
```

## 摘要和日报

生成未摘要文章：

```text
POST /api/summaries/generate
```

生成今日简报：

```text
POST /api/brief/generate
```

## 事件、搜索、收藏、专题

重建事件索引：

```text
POST /api/events/rebuild
```

查看事件列表和详情：

```text
GET /api/events
GET /api/events/{event_id}
```

搜索文章：

```text
GET /api/search?q=Claude
```

收藏文章：

```text
POST /api/bookmarks/{article_id}
GET /api/bookmarks
DELETE /api/bookmarks/{article_id}
```

创建专题追踪：

```json
{
  "name": "Agent",
  "keywords": ["agent", "workflow", "mcp"],
  "enabled": true
}
```

```text
POST /api/topics
GET /api/topics
GET /api/topics/{topic_id}/articles
```

## 可选鉴权

默认本地开发不启用鉴权。云服务器上如果只开放 API 给可信客户端，可以设置：

```bash
export AI_INTEL_API_KEY="your-secret"
```

启用后，除 `/api/health` 外的 API 需要传：

```text
x-api-key: your-secret
```

如果前端直接暴露给公网，建议先通过 Nginx、VPN 或登录态保护页面，不要把长期 API Key 写进浏览器代码。

## Docker Compose 部署

```bash
docker compose up -d --build
docker compose exec api python scripts/setup_db.py
```

默认端口：

- Web：`http://服务器IP/`
- API：`http://服务器IP:8000/api/health`

## 下一步建议

1. Web 搜索接入 `/api/search`，支持服务端搜索。
2. Web 内实现事件详情和专题详情面板。
3. 明确每日简报日期口径，当前代码使用 UTC date。
4. 增加来源质量评分、失败告警和备份恢复说明。

# TESTING.md

## 当前测试状态

当前仓库没有自动化测试脚本。

`package.json` 中已有脚本：

```bash
npm run dev
npm run build
npm run preview
```

没有发现：

- `npm test`
- Python 测试框架
- Playwright/Cypress
- CI 配置
- 小程序自动化测试

## 推荐验证命令

### 文档-only 变更

检查文件和链接即可，不强制运行构建。

### Web 前端变更

```bash
npm run build
```

该命令会执行：

```bash
tsc -b && vite build
```

需要本地预览时启动：

```bash
npm run dev
```

默认 Vite 开发地址：

```text
http://127.0.0.1:5178/
```

`npm run dev` 使用严格端口，`5178` 被占用时会直接失败。

### 后端 Python 变更

至少运行：

```bash
python -m compileall backend scripts server.py
```

Windows PowerShell 下建议先设置显式数据库连接串：

```powershell
$env:DATABASE_URL="postgresql://ai_intel:ai_intel@127.0.0.1:5432/latest_ai_updates"
```

如本地 PostgreSQL 可用，继续运行：

```bash
python scripts/setup_db.py
uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

然后访问：

```text
http://127.0.0.1:8000/api/health
```

### API 或数据库变更

建议手工验证：

```bash
curl http://127.0.0.1:8000/api/health
curl http://127.0.0.1:8000/api/items
curl http://127.0.0.1:8000/api/status
curl -X POST http://127.0.0.1:8000/api/events/rebuild
```

如启用 API Key：

```bash
curl -H "x-api-key: your-secret" http://127.0.0.1:8000/api/items
```

### Docker/Nginx 变更

```bash
docker compose config
docker compose up -d --build
docker compose exec api python scripts/setup_db.py
```

Windows 本地全栈预览使用：

```bash
docker compose -f docker-compose.local.yml config
docker compose -f docker-compose.local.yml up -d --build
docker compose -f docker-compose.local.yml exec api python scripts/setup_db.py
```

验证：

```text
http://127.0.0.1/
http://127.0.0.1:8000/api/health
```

Windows 本地预览地址：

```text
http://127.0.0.1:8080/
http://127.0.0.1:8080/api/health
```

### 小程序变更

当前只能手工验证：

1. 微信开发者工具打开 `miniapp/`。
2. 确认 `miniapp/app.js` 的 `apiBase`。
3. 首页加载资讯。
4. 详情页打开文章。
5. 刷新进度轮询。
6. 专题创建和专题详情。
7. 频道启用/停用。
8. 收藏和取消收藏。
9. 设置页调度开关和简报生成。

## 手工测试清单

### 后端

- [ ] `GET /api/health` 返回 `{"status":"ok"}`。
- [ ] `python scripts/setup_db.py` 可重复执行。
- [ ] 首次访问 `/api/items` 会自动建表并导入来源。
- [ ] `POST /api/refresh/start` 返回 job id。
- [ ] `GET /api/refresh/runs/{job_id}` 能看到来源级进度。
- [ ] 来源抓取失败时 `sources.failure_count` 和 `last_error` 更新。
- [ ] 抓取完成后 `articles`、`refresh_runs`、`refresh_jobs` 有数据。
- [ ] 刷新完成后事件索引会重建。
- [ ] 未配置 LLM 时摘要 fallback 到本地规则。
- [ ] 配置 LLM 后摘要 provider/model 正确写入。

### Web

- [ ] 首页首次加载不报错。
- [ ] 点击刷新按钮启动后台刷新。
- [ ] 刷新进度条更新并在完成后停止。
- [ ] 分类筛选和搜索生效。
- [ ] 分页按钮状态正确。
- [ ] 收藏和取消收藏生效。
- [ ] 单篇摘要重生成按钮生效。
- [ ] 今日简报生成生效。
- [ ] 侧边栏“查看报告”可进入报告视图。
- [ ] 报告视图能展示简报亮点、事件、分类热度、来源状态和高价值资讯。
- [ ] 报告视图“复制报告”按钮在浏览器允许剪贴板时可复制文本。
- [ ] 趋势、事件、专题、收藏、设置视图可切换。
- [ ] 来源启用/停用生效。
- [ ] 调度开关生效。
- [ ] 移动端布局可用。

### 小程序

- [ ] 首页加载资讯和事件。
- [ ] 搜索、分类和分页生效。
- [ ] 刷新按钮启动 job 并轮询。
- [ ] 文章详情可打开。
- [ ] 事件详情可打开。
- [ ] 专题可创建并查看命中文章。
- [ ] 频道页可启用/停用来源。
- [ ] 收藏页可查看收藏。
- [ ] 设置页可切换调度和生成简报。

### 部署

- [ ] Docker Compose 三个服务启动。
- [ ] `db` healthcheck 通过。
- [ ] `api` 能连接 `db`。
- [ ] `web` 的 `/api/` 反代到 API。
- [ ] `web` 静态页面刷新任意路径 fallback 到 `index.html`。
- [ ] 公网部署时不要把长期 API Key 写入前端。

## 建议补齐自动化测试

### P0

- 为 `backend.news` 的纯函数补单元测试：
  - `classify`
  - `score_importance`
  - `cleanup_title`
  - `normalize_item`
  - `parse_html_page`
  - `generate_local_summary`
- 为 `backend.repository.event_signature` 补测试。

### P1

- 为 FastAPI 接口加 pytest + TestClient。
- 为 repository 增加临时 PostgreSQL 或测试容器验证。
- 为 Web 增加 Vitest + React Testing Library。

### P2

- 增加 Playwright 浏览器关键流程。
- 小程序自动化验证待确认工具链。

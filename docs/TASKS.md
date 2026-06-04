# TASKS.md

本文按当前仓库状态整理后续任务。优先级只基于代码现状和风险，不包含未确认的产品规划。

## P0：接手和稳定性

- [x] 建立 `AGENTS.md` 和 `docs/` 开发文档体系。
- [x] 补充 Windows 本地开发、Docker Desktop 和 PostgreSQL 连接说明。
- [x] 新增 `docker-compose.local.yml`，用于 Windows 本地全栈预览，避免影响云端 Ubuntu Compose。
- [x] 修复全新数据库下 API 容器启动时 `settings` 表不存在导致重启的问题。
- [x] 修复 `scripts/setup_db.py` 直接运行时无法导入 `backend` 的问题。
- [x] 完成本地 Docker 全栈验证：
  - [x] `docker compose -f docker-compose.local.yml config`
  - [x] `docker compose -f docker-compose.local.yml up -d --build`
  - [x] `docker compose -f docker-compose.local.yml exec api python scripts/setup_db.py`
  - [x] Web/Nginx `http://127.0.0.1:8080/`
  - [x] API `http://127.0.0.1:8000/api/health`
  - [x] Nginx 反代 `http://127.0.0.1:8080/api/health`
  - [x] 手动刷新来源并确认入库数据
- [ ] 运行一次完整本地验证：
  - [ ] `npm install`
  - [ ] `npm run build`
  - [ ] `python -m compileall backend scripts server.py`
  - [ ] 本地 PostgreSQL 初始化
  - [ ] `uvicorn backend.main:app --host 127.0.0.1 --port 8000`
  - [ ] `npm run dev`
- [ ] 运行一次 Docker Compose 验证：
  - [ ] `docker compose config`
  - [ ] `docker compose up -d --build`
  - [ ] `docker compose exec api python scripts/setup_db.py`
  - [ ] Web 首页和 `/api/health`
- [ ] 明确 `server.py` 和 `public/` 是否保留。
- [ ] 明确每日简报日期口径，当前代码用 UTC date，调度默认 Asia/Shanghai。
- [ ] 为生产部署确认公网访问控制方案。
- [ ] 评估是否新增 `scripts/dev_windows.ps1`，一键启动 Windows 本地 PostgreSQL 和开发环境。

## P1：后端工程质量

- [ ] 为 `backend.news` 纯函数补测试：
  - [ ] `classify`
  - [ ] `score_importance`
  - [ ] `cleanup_title`
  - [ ] `normalize_item`
  - [ ] `parse_feed`
  - [ ] `parse_html_page`
  - [ ] `generate_local_summary`
- [ ] 为 `backend.repository.event_signature` 和 `rebuild_events` 规则补测试。
- [ ] 为 FastAPI 路由增加 pytest + TestClient。
- [ ] 为请求体增加 Pydantic schema：
  - [ ] source create/update
  - [ ] topic create
  - [ ] bookmark body
  - [ ] config update
- [ ] 设计数据库迁移方案。
- [ ] 为 `sources.json` 增加来源校验脚本。

## P2：产品体验

- [x] Web 侧边栏“查看报告”视图。
- [ ] Web 内实现事件详情页或详情面板。
- [ ] Web 内实现专题详情页或详情面板。
- [ ] Web 搜索接入 `/api/search`，支持服务端搜索。
- [ ] Web 来源管理支持新增来源和编辑 URL/type/kind/fetch_options。
- [ ] Web 刷新任务展示来源级错误列表。
- [ ] Web 摘要生成状态展示更明确。
- [ ] Web 每日简报支持历史日期查看。
- [ ] 小程序 API 失败时展示更具体错误。
- [ ] 小程序域名和 API Key 策略上线前确认。

## P3：数据和智能能力

- [ ] 事件聚合升级方案评估：
  - [ ] 更强规则
  - [ ] PostgreSQL 文本相似
  - [ ] embedding
  - [ ] LLM 聚类
- [ ] 摘要质量评估和 prompt 版本记录。
- [ ] 来源质量评分。
- [ ] 抓取失败告警。
- [ ] PostgreSQL 全文搜索或搜索索引。
- [ ] 文章归档和数据保留策略。

## P4：部署和运维

- [ ] 编写 `.env.example`。
- [ ] 增加生产 Nginx/HTTPS 示例。
- [ ] 增加备份和恢复文档。
- [ ] 增加日志级别和观测说明。
- [ ] 增加多实例部署限制说明或分布式锁。
- [ ] 增加 CI：前端 build、Python compile、测试。

## 暂不建议做

- [ ] 多用户账号体系。
- [ ] 团队协作。
- [ ] 通用 RSS 阅读器。
- [ ] 大型爬虫调度平台。
- [ ] 大型 UI 框架替换。
- [ ] 微服务拆分。

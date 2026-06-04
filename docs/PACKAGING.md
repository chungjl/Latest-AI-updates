# PACKAGING.md

本文记录当前部署、打包和发布方式。

当前云端部署目标仍按 Ubuntu/Linux 服务器理解。Windows 适配仅用于本地开发，见 `docs/WINDOWS_SETUP.md`；不要把 PowerShell 命令或 Windows 本地 PostgreSQL 方案用于云端生产部署。

本地 Windows 全栈预览可使用：

```bash
docker compose -f docker-compose.local.yml up -d --build
docker compose -f docker-compose.local.yml exec api python scripts/setup_db.py
```

访问：

```text
http://127.0.0.1:8080/
```

## Web 构建

命令：

```bash
npm run build
```

实际执行：

```bash
tsc -b && vite build
```

产物：

```text
dist/
```

预览：

```bash
npm run preview
```

## API 镜像

文件：

```text
Dockerfile.api
```

行为：

1. 基于 `python:3.12-slim`。
2. 安装 `requirements.txt`。
3. 复制 `backend/`、`scripts/`、`sources.json`、`app_config.json`。
4. 启动：

```bash
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

注意：

- API 启动时会先执行基础 `ensure_bootstrap()`，确保全新数据库有表、默认来源和默认配置。
- 镜像不自动执行 `scripts/setup_db.py`。
- 部署后仍建议手动执行初始化脚本，用于显式导入或更新 `sources.json` 中的默认来源。

## Web 镜像

文件：

```text
Dockerfile.web
```

行为：

1. 基于 `node:22-alpine` 构建。
2. 执行 `npm ci`。
3. 执行 `npm run build`。
4. 使用 `nginx:1.27-alpine` 提供静态文件。
5. 使用 `deploy/nginx.conf`。

## Docker Compose

文件：

```text
docker-compose.yml
```

服务：

- `db`：PostgreSQL 16。
- `api`：FastAPI 后端，暴露 `8000`。
- `web`：Nginx Web，暴露 `80`。

启动：

```bash
docker compose up -d --build
```

初始化数据库：

```bash
docker compose exec api python scripts/setup_db.py
```

查看日志：

```bash
docker compose logs -f api
docker compose logs -f web
docker compose logs -f db
```

## Nginx

文件：

```text
deploy/nginx.conf
```

规则：

```text
location /api/ -> proxy_pass http://api:8000
location /     -> try_files $uri $uri/ /index.html
```

该配置适配 React 单页应用刷新路径。

## 环境变量

Compose 默认：

```yaml
DATABASE_URL: postgresql://ai_intel:ai_intel@db:5432/ai_intel
TZ: Asia/Shanghai
```

生产建议按需配置：

```yaml
AI_INTEL_API_KEY: change-me
AI_INTEL_LLM_API_KEY: ...
AI_INTEL_LLM_MODEL: ...
AI_INTEL_FETCH_PROXY_URL: ...
```

不要在 Web 前端源码或小程序源码中硬编码长期 API Key。

## 小程序发布

目录：

```text
miniapp/
```

上线前检查：

1. `miniapp/app.js` 的 `apiBase` 指向正式 HTTPS API。
2. 微信小程序后台配置 request 合法域名。
3. 后端 CORS 和公网访问策略已确认。
4. 如果启用 `AI_INTEL_API_KEY`，需要设计小程序安全传递方式；当前代码没有自动附带 API Key。

## 旧版静态入口

`server.py` 和 `public/` 可作为历史/兼容入口阅读，但当前 Docker/Web 主线不使用它们。

如后续确认不再需要，应单独提出清理任务，并说明影响范围。

## 发布检查清单

- [ ] `npm run build` 通过。
- [ ] `python -m compileall backend scripts server.py` 通过。
- [ ] `docker compose config` 通过。
- [ ] `docker compose up -d --build` 成功。
- [ ] `docker compose exec api python scripts/setup_db.py` 成功。
- [ ] `/api/health` 返回 ok。
- [ ] Web 首页可打开。
- [ ] Web `/api/` 反代可用。
- [ ] 手动刷新来源成功或失败状态可解释。
- [ ] 定时刷新配置符合预期。
- [ ] 小程序 API 域名符合正式环境。
- [ ] 公网访问控制已确认。

# SETUP.md

## 环境要求

- Python：建议 3.12，`Dockerfile.api` 使用 `python:3.12-slim`。
- Node.js：`Dockerfile.web` 使用 Node 22；本地建议 Node 20+ 或 22。
- npm：仓库使用 `package-lock.json`。
- PostgreSQL：建议 16，`docker-compose.yml` 使用 `postgres:16-alpine`。
- 微信开发者工具：仅小程序开发需要。

Windows 原生 PowerShell 开发请优先阅读：

```text
docs/WINDOWS_SETUP.md
```

该项目最早偏 Ubuntu 命令习惯；Windows 下建议显式设置 `DATABASE_URL`，不要依赖默认 `postgresql:///latest_ai_updates`。云端 Ubuntu 部署不受 Windows 本地说明影响，仍按 `docs/PACKAGING.md` 执行。

## 安装后端依赖

```bash
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
```

Windows PowerShell 可使用：

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

## 安装前端依赖

```bash
npm install
```

## 初始化数据库

本地默认连接：

```text
postgresql:///latest_ai_updates
```

Windows 原生环境建议不要使用默认连接串，推荐用 Docker 跑 PostgreSQL 并设置：

```powershell
$env:DATABASE_URL="postgresql://ai_intel:ai_intel@127.0.0.1:5432/latest_ai_updates"
```

示例：

```bash
createdb latest_ai_updates
python scripts/setup_db.py
```

自定义连接：

```bash
export DATABASE_URL="postgresql://user:password@127.0.0.1:5432/latest_ai_updates"
python scripts/setup_db.py
```

PowerShell：

```powershell
$env:DATABASE_URL="postgresql://user:password@127.0.0.1:5432/latest_ai_updates"
python scripts/setup_db.py
```

## 启动后端

```bash
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

健康检查：

```text
http://127.0.0.1:8000/api/health
```

## 启动 Web 前端

```bash
npm run dev
```

默认地址：

```text
http://127.0.0.1:5178
```

Vite dev server 会把 `/api` 代理到：

```text
http://127.0.0.1:8000
```

`npm run dev` 使用严格端口，`5178` 被占用时会直接失败，避免自动漂移到其他端口。

## 生产构建

```bash
npm run build
```

构建内容：

```bash
tsc -b && vite build
```

预览：

```bash
npm run preview
```

## Docker Compose

启动：

```bash
docker compose up -d --build
```

初始化 DB：

```bash
docker compose exec api python scripts/setup_db.py
```

默认服务：

- Web：`http://服务器IP/`
- API：`http://服务器IP:8000/api/health`

Compose 数据库名和本地默认库名不同：

- Compose：`ai_intel`
- 本地默认：`latest_ai_updates`

## 小程序开发

打开方式：

```text
微信开发者工具 -> 导入项目 -> 选择 miniapp/
```

API base 配置：

```text
miniapp/app.js
```

默认：

```text
https://claudeinfo.cn/api
```

本地或临时服务器调试时修改 `apiBase`，并在微信开发者工具中按需要勾选：

```text
详情 -> 本地设置 -> 不校验合法域名、web-view、TLS 版本以及 HTTPS 证书
```

正式上线前，在微信小程序后台配置 request 合法域名。

## 环境变量

### 数据库和鉴权

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql:///latest_ai_updates` | PostgreSQL 连接串 |
| `AI_INTEL_API_KEY` | 空 | 启用后保护除 `/api/health` 外的 `/api/*` |

### 抓取

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `AI_INTEL_REQUEST_TIMEOUT_SECONDS` | `8` | 同步抓取单请求超时 |
| `AI_INTEL_BACKGROUND_REQUEST_TIMEOUT_SECONDS` | `45` | 后台刷新单请求超时 |
| `AI_INTEL_BACKGROUND_REFRESH_TIMEOUT_SECONDS` | `BACKGROUND_REQUEST_TIMEOUT_SECONDS + 90` | 后台刷新总超时 |
| `AI_INTEL_FETCH_CONCURRENCY` | `4` | 抓取并发 |
| `AI_INTEL_SKIP_FAILED_SOURCES_THRESHOLD` | `0` | 连续失败达到阈值后跳过来源，0 表示不跳过 |
| `AI_INTEL_FETCH_PROXY_URL` | 空 | 代理 fallback URL |
| `AI_INTEL_FETCH_PROXY_SOURCES` | `Hugging Face Blog` | 默认允许代理 fallback 的来源名列表 |

### LLM 摘要

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `AI_INTEL_LLM_API_KEY` | 空 | LLM API Key |
| `OPENAI_API_KEY` | 空 | `AI_INTEL_LLM_API_KEY` 为空时使用 |
| `AI_INTEL_LLM_BASE_URL` | `https://api.openai.com/v1` | OpenAI-compatible base URL |
| `AI_INTEL_LLM_MODEL` | `gpt-4o-mini` | 模型名 |
| `AI_INTEL_LLM_MAX_TOKENS` | `1024` | 最大输出 token |
| `AI_INTEL_SUMMARY_ENRICH_LIMIT` | `200` | 刷新后后台摘要补全上限，最小 20 |
| `AI_INTEL_SUMMARY_CONCURRENCY` | `3` | 摘要生成并发 |

## 常用排查命令

类型检查和构建：

```bash
npm run build
```

Python 语法检查：

```bash
python -m compileall backend scripts server.py
```

Docker 配置检查：

```bash
docker compose config
```

手动刷新：

```bash
curl -X POST http://127.0.0.1:8000/api/refresh/start
```

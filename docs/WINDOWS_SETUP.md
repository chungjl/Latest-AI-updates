# WINDOWS_SETUP.md

本文记录从 Ubuntu 开发环境迁移到 Windows 后的推荐运行方式和注意点。

本文只适用于 Windows 本地开发环境。云端生产部署仍按 Ubuntu/Linux + Docker Compose 路线执行，继续参考 `docs/PACKAGING.md` 和服务器上的部署脚本；不要把本文里的 PowerShell 命令、Windows 路径或本地 PostgreSQL 容器方案套用到云服务器。

## 推荐方案

Windows 下推荐两种方式：

1. Windows 原生运行 Python 后端和 Vite 前端，PostgreSQL 用 Docker 单独跑。
2. 用 Docker Desktop 一次性跑完整 `docker-compose.yml`。

如果你继续用 WSL2 Ubuntu 开发，也可以沿用 README 里的 Linux 命令；但在 Windows 原生 PowerShell 下，不要直接复制 `python3`、`source .venv/bin/activate`、`sudo -u postgres` 这类 Ubuntu 命令。

## 方案 A：Windows 原生 + Docker PostgreSQL

这是本地迭代最方便的方式。

### 1. 准备环境

需要：

- Python 3.12
- Node.js 20+ 或 22
- Docker Desktop
- PowerShell

建议确认版本：

```powershell
python --version
node --version
npm --version
docker version
```

如果 `python` 不可用，可尝试：

```powershell
py -3 --version
```

### 2. 启动 PostgreSQL

```powershell
docker run --name ai-intel-postgres `
  -e POSTGRES_DB=latest_ai_updates `
  -e POSTGRES_USER=ai_intel `
  -e POSTGRES_PASSWORD=ai_intel `
  -p 5432:5432 `
  -d postgres:16-alpine
```

已创建过容器时：

```powershell
docker start ai-intel-postgres
```

### 3. 设置数据库连接

PowerShell 当前会话：

```powershell
$env:DATABASE_URL="postgresql://ai_intel:ai_intel@127.0.0.1:5432/latest_ai_updates"
```

说明：

- 仓库默认 `postgresql:///latest_ai_updates` 更偏 Linux/本机 PostgreSQL 场景。
- Windows 原生环境建议显式设置 TCP 连接串。
- `$env:DATABASE_URL=...` 只对当前 PowerShell 会话生效；新窗口需要重新设置。

### 4. 安装后端依赖

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

如果 PowerShell 阻止激活脚本，可临时放开当前进程：

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
.\.venv\Scripts\Activate.ps1
```

### 5. 初始化数据库

确保当前 PowerShell 已设置 `DATABASE_URL`，然后运行：

```powershell
python scripts\setup_db.py
```

### 6. 启动后端

```powershell
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

验证：

```powershell
Invoke-WebRequest http://127.0.0.1:8000/api/health
```

### 7. 启动前端

新开一个 PowerShell：

```powershell
npm install
npm run dev
```

打开：

```text
http://127.0.0.1:5178
```

Vite 会把 `/api` 代理到：

```text
http://127.0.0.1:8000
```

`npm run dev` 固定使用 `5178` 且启用严格端口。如果该端口被占用，需要先释放端口或修改 `vite.config.ts` 和 `package.json` 中的 Vite 端口。

## 方案 B：Docker Compose 全量运行

适合验证生产部署形态。

Windows 本地建议使用仓库里的本地专用 Compose 文件：

```text
docker-compose.local.yml
```

它和云端 `docker-compose.yml` 分开，避免本地端口策略影响 Ubuntu 生产部署：

- Web/Nginx：`8080:80`
- API：`8000:8000`
- PostgreSQL：`55432:5432`

### 1. 启动

```powershell
docker compose -f docker-compose.local.yml up -d --build
```

### 2. 初始化数据库

```powershell
docker compose -f docker-compose.local.yml exec api python scripts/setup_db.py
```

### 3. 访问

```text
http://127.0.0.1:8080/
http://127.0.0.1:8000/api/health
```

### 4. 常见端口冲突

本地 Compose 暴露：

- Web：`8080`
- API：`8000`
- PostgreSQL：`55432`

如果 Windows 上 8080 或 8000 端口被占用，可临时修改 `docker-compose.local.yml` 里的宿主机端口，不要改云端用的 `docker-compose.yml`。

云端 Ubuntu 部署仍使用：

```powershell
docker compose up -d --build
docker compose exec api python scripts/setup_db.py
```

并按 `docker-compose.yml` 暴露 Web 到 80。

如果只想把云端 Compose 临时改成本地 8080，不推荐直接修改 `docker-compose.yml`。优先使用 `docker-compose.local.yml`。

示例端口改法：

```yaml
ports:
  - "8080:80"
```

然后访问：

```text
http://127.0.0.1:8080/
```

## 方案 C：WSL2 Ubuntu

如果你继续在 WSL2 的 Ubuntu 里开发：

- Linux 命令可以继续使用。
- 建议把仓库放在 WSL 文件系统内，例如 `~/code/Latest-AI-updates`，不要频繁在 `/mnt/c/...` 下跑大量 Node/Python 文件操作。
- Docker Desktop 可开启 WSL integration。
- 从 Windows 浏览器访问 WSL 里的 Vite dev server 时，`vite --host 0.0.0.0` 已经适配。

## Windows 注意点

### PostgreSQL 默认连接串

代码默认：

```text
postgresql:///latest_ai_updates
```

在 Windows 原生环境下，这通常会尝试使用当前 Windows 用户或本机默认 PostgreSQL 配置，容易出现用户、密码或库不存在的问题。

建议始终显式设置：

```powershell
$env:DATABASE_URL="postgresql://ai_intel:ai_intel@127.0.0.1:5432/latest_ai_updates"
```

### curl fallback

`backend/fetching.py` 对部分来源支持 `curl` fallback。Windows 10/11 通常自带 `curl.exe`。

确认：

```powershell
curl.exe --version
```

如果没有 curl，可安装 Git for Windows、Windows 包管理器里的 curl，或直接用 Docker Compose 跑 API。

### shell 脚本

`scripts/deploy_server.sh` 是 Linux shell 脚本，不适合直接在 PowerShell 中运行。

Windows 下需要：

- WSL2
- Git Bash
- 或改写为 PowerShell 脚本

### 环境变量持久化

PowerShell `$env:VAR=...` 只影响当前窗口。

如果要持久化，可以使用系统环境变量设置界面，或：

```powershell
setx DATABASE_URL "postgresql://ai_intel:ai_intel@127.0.0.1:5432/latest_ai_updates"
```

注意：`setx` 对新打开的终端生效，不会影响当前窗口。

### 防火墙和代理

如果抓取大量来源失败，先检查：

- Windows 防火墙
- 公司代理
- Docker Desktop 网络
- 是否需要配置 `AI_INTEL_FETCH_PROXY_URL`

## Windows 快速启动脚本草案

当前仓库还没有正式 Windows 启动脚本。可以后续新增：

```text
scripts/dev_windows.ps1
```

建议脚本职责：

1. 检查 Docker Desktop。
2. 启动或创建 PostgreSQL 容器。
3. 设置当前会话 `DATABASE_URL`。
4. 创建虚拟环境并安装依赖。
5. 执行 `scripts/setup_db.py`。
6. 输出后端和前端启动命令。

是否新增脚本：待确认。

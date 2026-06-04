# IMPLEMENTATION_PROMPTS.md

本文提供后续迭代时可直接使用的提示词模板。

## 开始下一阶段

```text
按 AGENTS.md 执行，开始下一阶段。先读 docs/PROJECT_OVERVIEW.md、docs/PROGRESS.md、docs/TASKS.md，再选择当前最合理的一项任务推进。改动前说明理解、影响范围和计划，完成后运行验证并更新文档。
```

## 指定任务开发

```text
按 AGENTS.md 执行，完成「这里写任务」。只修改相关模块，不做无关重构。完成后更新 docs/PROGRESS.md 和 docs/TASKS.md；如果涉及 API、数据库、部署或测试，也同步更新对应文档。
```

## 后端接口开发

```text
按 AGENTS.md 执行，为后端新增/修改「接口名称」。先阅读 docs/API.md、docs/DATABASE.md、backend/main.py、backend/news.py、backend/repository.py。需要补 Pydantic schema 时说明影响。完成后同步 Web 和 miniapp 调用方，运行 Python compile 和前端 build，并更新文档。
```

## 数据库变更

```text
按 AGENTS.md 执行，设计并实现「数据库变更」。先阅读 docs/DATABASE.md、backend/db.py、backend/repository.py。必须说明已有数据兼容和迁移策略，不要只改 SCHEMA_SQL。完成后更新 docs/DATABASE.md、docs/DECISIONS.md、docs/SETUP.md 和 docs/TASKS.md。
```

## Web 前端功能

```text
按 AGENTS.md 执行，实现 Web 前端「功能名称」。先阅读 docs/ARCHITECTURE.md、docs/MODULES.md、src/main.tsx、相关 components 和 src/types.ts。保持当前仪表盘风格，不引入大型 UI 框架。完成后运行 npm run build 并更新文档。
```

## 小程序功能

```text
按 AGENTS.md 执行，实现小程序「功能名称」。先阅读 docs/API.md、miniapp/README.md、miniapp/app.js、miniapp/utils/api.js 和相关页面。确认 API base、request 合法域名和 Web 端是否也需要同步。完成后更新 docs/MODULES.md、docs/TESTING.md 和 docs/PROGRESS.md。
```

## 部署排查

```text
按 AGENTS.md 执行，排查部署问题「现象」。先阅读 docs/PACKAGING.md、docker-compose.yml、Dockerfile.api、Dockerfile.web、deploy/nginx.conf 和 docs/SETUP.md。优先用 docker compose config、容器日志和 /api/health 定位。不要改业务代码，除非确认根因。
```

## Windows 环境适配

```text
按 AGENTS.md 执行，处理 Windows 环境问题「现象」。先阅读 docs/WINDOWS_SETUP.md、docs/SETUP.md、docs/DATABASE.md、docker-compose.yml 和 requirements.txt。优先确认 DATABASE_URL、Docker Desktop、PostgreSQL 端口、PowerShell 虚拟环境激活和 curl.exe。不要把 Ubuntu-only 命令写成 Windows 可用命令。
```

## 收尾

```text
按 AGENTS.md 收尾。检查当前改动，运行必要验证，更新 docs/PROGRESS.md、docs/TASKS.md；如有 API、数据库、架构、部署、测试变化，同步更新对应文档。最后输出改动范围、涉及文件、验证方式、文档更新、风险和建议下一步。
```

## 审查

```text
按 AGENTS.md 做审查。不要直接改代码。重点检查和当前项目定位、后端分层、数据库兼容、API 客户端同步、Web/小程序一致性、部署安全和测试缺口相关的问题。按严重程度输出发现。
```

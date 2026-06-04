# API.md

本文记录当前 FastAPI 后端暴露的 HTTP API。接口来源以 `backend/main.py` 为准。

## Base URL

本地后端：

```text
http://127.0.0.1:8000/api
```

Web 开发环境通过 Vite proxy 访问：

```text
/api
```

小程序默认配置：

```text
https://claudeinfo.cn/api
```

配置位置：

```text
miniapp/app.js
```

## 鉴权

默认不启用鉴权。

设置环境变量后启用：

```bash
AI_INTEL_API_KEY=your-secret
```

启用后：

- `/api/health` 不需要鉴权。
- 其他 `/api/*` 需要传 `x-api-key` header 或 `api_key` query。
- `OPTIONS` 请求放行。

示例：

```bash
curl -H "x-api-key: your-secret" http://127.0.0.1:8000/api/items
```

注意：当前 Web 前端和小程序不会自动附带 API Key。不要把长期 API Key 写进浏览器或小程序代码。

## 通用约定

- 响应为 JSON。
- 时间字段多数是 ISO 8601 字符串。
- 不存在的资源当前常返回 `null`，而不是统一 404。
- 当前路由参数和请求体大多直接使用 `dict`，没有 Pydantic schema 校验。

## Health

| Method | Path | 说明 |
| --- | --- | --- |
| GET | `/api/health` | 健康检查 |

响应：

```json
{ "status": "ok" }
```

## 资讯

| Method | Path | 说明 |
| --- | --- | --- |
| GET | `/api/items` | 获取资讯池 |

响应字段：

```ts
{
  last_updated: string | null
  items: NewsItem[]
  errors?: Array<{ source: string; error: string }>
  stats?: { sources?: number; fetched?: number; stored?: number }
}
```

`NewsItem` 主要字段：

```ts
{
  id: string
  title: string
  url: string
  summary: string
  published_at: string | null
  fetched_at: string
  created_at?: string
  source: string
  source_type: string
  source_url?: string
  category: string
  importance: number
  ai_one_liner?: string
  ai_why_important?: string
  ai_audience?: string
  ai_provider?: string
  ai_model?: string
}
```

## 来源

| Method | Path | 说明 |
| --- | --- | --- |
| GET | `/api/sources` | 来源列表 |
| POST | `/api/sources` | 新增或按 name 更新来源 |
| PATCH | `/api/sources/{source_id}` | 更新来源字段或 config |

创建来源示例：

```json
{
  "name": "Example AI Blog",
  "url": "https://example.com/feed.xml",
  "type": "官方来源",
  "kind": "feed",
  "enabled": true
}
```

HTML 页面来源示例：

```json
{
  "name": "Example News",
  "url": "https://example.com/news",
  "type": "官方来源",
  "kind": "html_page",
  "link_patterns": ["/news/"],
  "enabled": true
}
```

## 摘要

| Method | Path | Query | 说明 |
| --- | --- | --- | --- |
| GET | `/api/summaries` | `limit=20` | 最近摘要 |
| POST | `/api/summaries/generate` | `limit=20` | 为未摘要文章生成摘要 |
| POST | `/api/articles/{article_id}/summary/regenerate` | - | 重生成单篇文章摘要 |

摘要生成策略：

- 有 `AI_INTEL_LLM_API_KEY` 或 `OPENAI_API_KEY` 时尝试 LLM。
- LLM 失败或未配置时使用本地规则摘要。

## 每日简报

| Method | Path | 说明 |
| --- | --- | --- |
| GET | `/api/brief/today` | 获取今日简报，可能返回 `null` |
| POST | `/api/brief/generate` | 生成今日简报 |

当前简报日期使用 UTC date。若产品要按北京时间统计，需要调整实现并更新文档。

## 事件

| Method | Path | Query | 说明 |
| --- | --- | --- | --- |
| GET | `/api/events` | `limit=50` | 事件列表 |
| POST | `/api/events/rebuild` | `limit=1000` | 重建事件索引 |
| GET | `/api/events/{event_id}` | - | 事件详情和关联文章 |

当前事件聚合使用标题关键词签名和分类规则。

## 搜索

| Method | Path | Query | 说明 |
| --- | --- | --- | --- |
| GET | `/api/search` | `q`, `limit=50` | 搜索文章 |

搜索范围：

- 标题
- 摘要
- AI 摘要字段
- 来源名
- 分类

当前实现使用 PostgreSQL `ILIKE`，不是全文索引。

## 收藏

| Method | Path | Body | 说明 |
| --- | --- | --- | --- |
| GET | `/api/bookmarks` | - | 收藏列表 |
| POST | `/api/bookmarks/{article_id}` | `{ "note": "" }` 可选 | 收藏文章或更新备注 |
| DELETE | `/api/bookmarks/{article_id}` | - | 删除收藏 |

如果文章不存在，创建收藏返回 `null`。

## 专题

| Method | Path | Body / Query | 说明 |
| --- | --- | --- | --- |
| GET | `/api/topics` | - | 专题列表 |
| POST | `/api/topics` | `{ name, keywords, enabled }` | 创建或更新专题 |
| GET | `/api/topics/{topic_id}/articles` | `limit=50` | 获取专题命中文章 |

创建专题示例：

```json
{
  "name": "Agent",
  "keywords": ["agent", "workflow", "mcp"],
  "enabled": true
}
```

专题命中使用关键词 `ILIKE` 匹配标题、摘要、AI 摘要和分类。

## 系统状态和配置

| Method | Path | Body | 说明 |
| --- | --- | --- | --- |
| GET | `/api/status` | - | 获取调度配置、刷新状态、刷新历史 |
| GET | `/api/config` | - | 获取 app config |
| PUT | `/api/config` | config patch | 更新 app config |

调度开关示例：

```json
{
  "scheduler": {
    "enabled": false
  }
}
```

`write_app_config()` 会同时写入 `app_config.json` 和 PostgreSQL `settings` 表。

## 刷新

| Method | Path | 说明 |
| --- | --- | --- |
| POST | `/api/refresh` | 同步执行刷新 |
| GET | `/api/refresh` | 同步执行刷新，兼容浏览器直接访问 |
| POST | `/api/refresh/start` | 启动后台刷新任务 |
| GET | `/api/refresh/current` | 最近一个刷新任务 |
| GET | `/api/refresh/runs/{job_id}` | 指定刷新任务详情 |

推荐前端使用后台刷新：

```text
POST /api/refresh/start
GET /api/refresh/runs/{job_id}
```

同步刷新可能阻塞请求直到所有来源完成。

## 客户端调用位置

Web：

- `src/main.tsx`
- `src/types.ts`

小程序：

- `miniapp/utils/api.js`
- `miniapp/pages/*`

新增或修改 API 时必须同时检查 Web 和小程序调用方。


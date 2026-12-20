# 边缘动态博客名片

零额外建表的 OpenRin 边缘动态 SVG 名片插件，在 Cloudflare Workers 边缘实时生成站点名片、最新文章列表、单篇文章预览卡与扁平统计徽章，适合嵌入 GitHub Profile README、个人主页与外站。

- **四类 SVG 端点**：站点名片（`profile.svg`）、最新文章列表（`latest.svg`）、单篇预览卡（`post/:slug.svg`）与扁平指标徽章（`badge/:metric.svg`）。
- **四套内置主题**：通过 `?theme=` 切换 `light`、`dark`、`rose`、`slate`，均采用克制的圆角细边框设计。
- **零建表与渐进降级**：不创建额外 D1 数据表；统计、评论、友链与标签表不存在时自动优雅降级为 `0` 或空列表。
- **安全与边缘缓存**：所有动态文本均经过严格 XML 转义与控制字符清洗，密码保护文章不会泄露摘要，响应默认启用边缘缓存。

## 界面预览

![边缘动态博客名片工作台，支持多配色实时预览 SVG 并一键复制嵌入代码](/screenshots/plugin-blog-cards-studio.webp)

## 安装与快速使用

### 安装

- **后台一键安装**：前往管理后台插件市场，搜索并安装 `openRin/plugin-blog-cards`。
- **环境变量安装**：在部署配置中加入以下变量并重新部署：

```bash
RIN_PLUGINS="openRin/plugin-blog-cards#main"
```

### 快速使用

1. 进入管理后台左侧菜单的 **博客名片**（`/admin/blog-cards`）。
2. 在工作台选择卡片类型（站点名片 / 最新文章 / 单篇文章 / 指标徽章）与主题配色。
3. 按需调整显示条数（`1–5`）、语言（`lang`）、文章别名（`slug`）或统计指标。
4. 实时预览无误后，一键复制 Markdown、HTML 或直链代码并粘贴到 GitHub README。

## 使用提示

- 支持 **R2 静态镜像** 模式：清单已声明 `workerRoutes: ["/cards/"]`，站点重新部署后 `/cards/*` 会直达 Worker；重新部署前也可立即通过 `/api/v1/blog-cards/*` 访问全部端点。
- 所有 `200` SVG 响应固定返回 `Content-Type: image/svg+xml; charset=utf-8`、`Cache-Control: public, max-age=300, s-maxage=600` 与 `X-Content-Type-Options: nosniff`。
- 查询不存在或未公开的文章时，`/cards/post/:slug.svg` 返回 HTTP `404` 及风格一致的 SVG 提示卡。
- 徽章指标支持 `posts`（文章数）、`views`（阅读量）、`comments`（已通过评论）与 `friends`（已通过友链）。

<details>
<summary>开发者参考（SVG 端点、查询参数与 MCP 工具）</summary>

### SVG 端点

所有端点同时挂载于 `/cards/*` 与 `/api/v1/blog-cards/*`（公开只读，无需登录）：

| 路径 | 查询参数 | 说明 |
| --- | --- | --- |
| `GET /cards/profile.svg` | `theme`, `lang` | 站点名片：站点名称、简介、文章数、总阅读量与最新文章标题。 |
| `GET /cards/latest.svg` | `limit` (1–5), `theme`, `lang` | 最新文章列表卡，默认返回 3 篇。 |
| `GET /cards/post/:slug.svg` | `theme`, `lang` | 单篇文章预览卡（标题、日期、预计阅读时长、标签与摘要）；不存在时返回 404 SVG。 |
| `GET /cards/badge/:metric.svg` | `theme`, `lang` | 扁平指标徽章，`:metric` 支持 `posts` / `views` / `comments` / `friends`。 |

### 辅助元信息接口

| 方法与路径 | 说明 |
| --- | --- |
| `GET /api/v1/blog-cards/meta` | 返回站点名、简介、四项统计数字以及最近 10 篇公开文章（`slug` 与 `title`），供后台工作台快速选择。 |

### MCP 工具

当站点启用 MCP 插件时自动注册以下只读工具：

| 工具名 | 变更 | 说明 |
| --- | --- | --- |
| `get_blog_card_snippets` | 否 | 根据主题、语言、数量、文章 `slug` 或徽章指标，返回可直接粘贴的直链、Markdown 与 HTML 嵌入片段。 |

### 零建表与安全说明

- 插件不声明 `migrations` 或 `ownedTables`，直接只读查询 `site_settings`、`entries`、`entry_translations`，并对 `entry_stats`、`comments`、`friends`、`tags`、`entry_tags` 做异常兜底降级。
- 所有写入 SVG XML 的字符串均通过 `escapeXml` 转义并剥离非法 XML 控制字符，配合 `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'` 与 `X-Content-Type-Options: nosniff` 杜绝 XSS 风险。

</details>

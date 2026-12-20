# Edge Blog Cards & Badges

Zero-table edge SVG plugin for OpenRin that renders live blog profile cards, latest post lists, single post previews, and flat metric badges at the Cloudflare Workers edge—ready to embed in GitHub Profile READMEs and external sites.

- **4 SVG endpoints**: Profile card (`profile.svg`), latest posts list (`latest.svg`), single post preview (`post/:slug.svg`), and flat metric badges (`badge/:metric.svg`).
- **4 crisp themes**: Switch between `light`, `dark`, `rose`, and `slate` via `?theme=`, styled with clean rounded cards and subtle borders.
- **Zero-table & resilient**: Requires no D1 migrations; optional plugin tables (`entry_stats`, `comments`, `friends`, `tags`) degrade gracefully to `0` or empty lists when absent.
- **Safe & cacheable**: Every dynamic field is XML-escaped with control-character stripping, password-protected posts never leak summaries, and responses ship with edge cache headers.

## Preview

![Edge Blog Cards studio with live SVG preview, color themes, and one-click embed code copy](/screenshots/plugin-blog-cards-studio.webp)

## Installation & Quick Usage

### Install

- **One-click in Admin**: Open the plugin marketplace in Admin and install `openRin/plugin-blog-cards`.
- **Via environment variable**: Add the following to your deployment config and redeploy:

```bash
RIN_PLUGINS="openRin/plugin-blog-cards#main"
```

### Quick Usage

1. Open **Blog Cards** (`/admin/blog-cards`) from the Admin sidebar.
2. Pick a card type (`profile`, `latest`, `post`, or `badge`) and theme (`light`, `dark`, `rose`, or `slate`).
3. Adjust optional parameters such as post limit (`1–5`), locale (`lang`), post slug, or badge metric.
4. Preview the rendered SVG live and copy the Markdown, HTML, or direct URL snippet in one click.

## Tips

- **R2 Static Mirror support**: The manifest declares `workerRoutes: ["/cards/"]` so `/cards/*` hits the Worker directly after redeploying with a compatible build. Before redeploying, `/api/v1/blog-cards/*` serves every endpoint immediately.
- Successful SVG responses return `Content-Type: image/svg+xml; charset=utf-8`, `Cache-Control: public, max-age=300, s-maxage=600`, and `X-Content-Type-Options: nosniff`.
- Requesting a missing or unpublished slug on `/cards/post/:slug.svg` returns HTTP `404` with a styled fallback SVG card.
- Supported badge metrics: `posts`, `views`, `comments`, and `friends`.

<details>
<summary>Developer Reference (SVG Endpoints, Parameters & MCP Tool)</summary>

### SVG Endpoints

Every endpoint is mounted at both `/cards/*` and `/api/v1/blog-cards/*` (public read-only, no authentication required):

| Path | Query Params | Description |
| --- | --- | --- |
| `GET /cards/profile.svg` | `theme`, `lang` | Site profile card with site name, tagline, post count, total views, and latest post title. |
| `GET /cards/latest.svg` | `limit` (1–5), `theme`, `lang` | Latest published posts list card (defaults to 3 posts). |
| `GET /cards/post/:slug.svg` | `theme`, `lang` | Single post preview card (title, date, estimated reading time, tags, summary); returns a 404 SVG if not found. |
| `GET /cards/badge/:metric.svg` | `theme`, `lang` | Flat Shields-style metric badge for `posts`, `views`, `comments`, or `friends`. |

### Metadata Endpoint

| Method & Path | Description |
| --- | --- |
| `GET /api/v1/blog-cards/meta` | Returns site name, description, four metric counts, and up to 10 recent public posts (`slug`, `title`) for the Admin Studio quick-picker. |

### MCP Tool

Automatically registered when the MCP plugin is active (read-only):

| Tool | Mutating | Description |
| --- | --- | --- |
| `get_blog_card_snippets` | No | Returns ready-to-paste direct URLs, Markdown, and HTML embed snippets for profile, latest, post, and metric badge cards. |

### Zero-Table & Security Notes

- The plugin declares no `migrations` or `ownedTables`. It queries `site_settings`, `entries`, and `entry_translations` read-only and wraps optional tables (`entry_stats`, `comments`, `friends`, `tags`, `entry_tags`) in defensive fallbacks.
- All dynamic values interpolated into SVG XML pass through `escapeXml` and control-character stripping, served alongside `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'` and `X-Content-Type-Options: nosniff`.

</details>

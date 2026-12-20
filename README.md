# @openrin/plugin-blog-cards

Official zero-table OpenRin edge plugin that renders crisp SVG blog profile cards, latest post lists, single post previews, and flat Shields-style metric badges (`/cards/*` and `/api/v1/blog-cards/*`) for GitHub Profile READMEs and external embeds.

## Features

- **4 SVG Endpoints**: Profile card (`/cards/profile.svg`), latest posts card (`/cards/latest.svg`), single post preview card (`/cards/post/:slug.svg`), and flat metric badges (`/cards/badge/:metric.svg` for `posts`, `views`, `comments`, `friends`).
- **4 Crisp Themes**: `light`, `dark`, `rose`, and `slate` via `?theme=...`.
- **Zero-Table & Defensive**: Reads existing OpenRin tables (`site_settings`, `entries`, `entry_translations`) and gracefully degrades optional plugin tables (`entry_stats`, `comments`, `friends`, `tags`) to `0` / `[]` if not installed.
- **Strict XML Safety**: Every dynamic field is XML-escaped and control-character sanitized with `X-Content-Type-Options: nosniff` and sandboxed CSP headers; password-protected posts never leak summaries.
- **Interactive Admin Studio**: Live SVG preview, theme/type controls, recent post quick-picker, and one-click copy Markdown, HTML, and direct URL snippets.
- **4-Locale i18n & MCP**: Full `en`, `zh-CN`, `zh-TW`, and `ja` localization plus the `get_blog_card_snippets` MCP tool.

## Preview

<a href="https://docs.openrin.org/screenshots/plugin-blog-cards-studio.webp"><img src="https://docs.openrin.org/screenshots/plugin-blog-cards-studio-1440w.webp" alt="Edge Blog Cards studio with live SVG preview, color themes, and one-click embed code copy" /></a>

## Installation

Add to `RIN_PLUGINS` or install from the OpenRin Admin plugin marketplace:

```bash
RIN_PLUGINS="openRin/plugin-blog-cards#main"
```

See bilingual documentation in [docs/zh_CN/index.md](./docs/zh_CN/index.md) and [docs/en_US/index.md](./docs/en_US/index.md).

## Development

```bash
bun install
bun run check
bun test
```

## License

MIT

# AGENTS.md — `@openrin/plugin-blog-cards`

Standalone official OpenRin plugin (`openRin/plugin-blog-cards`) generating zero-table edge SVG profile cards, latest post lists, post preview cards, and Shields-style badges (`/cards/*` and `/api/v1/blog-cards/*`) with an interactive Admin Studio and MCP snippet tool.

## Commands

- `bun install` — install dependencies against published `@openrin/*` `1.0.1` packages.
- `bun run check` — strict TypeScript check (`tsc --noEmit`).
- `bun test` — run unit and integration tests using `bun:sqlite`.

## Conventions

- **Manifest**: `manifestVersion: 2`, `id: "blog-cards"`, `kind: "plugin"`, zero-table (no `migrations` or `ownedTables`).
- **Security**: Every dynamic string interpolated into SVG XML must pass `escapeXml(...)` (and strip control characters); password-protected entries never leak summaries or plain text. SVG responses always include `Content-Type: image/svg+xml; charset=utf-8` and `X-Content-Type-Options: nosniff`.
- **Caching**: Public 200 SVG responses send `Cache-Control: public, max-age=300, s-maxage=600`; missing post 404 SVG responses send `public, max-age=60, s-maxage=120`.
- **Defensive Queries**: Optional plugin tables (`entry_stats`, `comments`, `friends`, `tags`, `entry_tags`) are queried defensively and gracefully degrade to `0` / `[]` when missing.
- **Styling**: Pure `.less` consuming global `var(--rin-*)` tokens directly. Never `@import "@openrin/ui/styles/*.less"`, never use Tailwind, and never use left accent borders (in CSS or SVG).
- **i18n**: Keep all 4-locale dictionaries (`en`, `zh-CN`, `zh-TW`, `ja`) in `src/i18n/dictionaries/` with compile-time parity checks.
- **Docs**: Keep exact H1 parity (`# 边缘动态博客名片` / `# Edge Blog Cards & Badges`).
- **Workers**: No Node-only APIs in `src/` outside `src/__tests__/`; no `waitUntil`.

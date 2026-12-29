import { Database } from "bun:sqlite";
import { describe, expect, it } from "bun:test";
import type { RinD1Database, RinD1PreparedStatement, RinD1Result } from "@openrin/contracts";
import { Router } from "@openrin/contracts/router";
import type {
  McpService,
  McpToolDefinition,
  McpToolExecutionContext,
} from "@openrin/plugin-kernel/server";
import type {
  SsrPageDefinition,
  SsrPageMatchContext,
  SsrRegistryService,
} from "@openrin/plugin-kernel/ssr";
import type { ServerEnv } from "@openrin/server";
import { AppError } from "@openrin/server/errors";
import manifest from "../../rin.plugin.json";
import {
  cleanSingleLine,
  escapeXml,
  estimateReadingMinutes,
  formatCompactNumber,
  formatShortDate,
  truncateText,
  wrapTextLines,
} from "../lib/escape.ts";
import {
  loadBlogCardStats,
  loadLatestPosts,
  loadPostCardData,
  loadSiteCardInfo,
} from "../lib/queries.ts";
import {
  renderBadgeSvg,
  renderLatestCardSvg,
  renderNotFoundCardSvg,
  renderPostCardSvg,
  renderProfileCardSvg,
} from "../lib/svg-cards.ts";
import {
  buildCardSnippet,
  buildCardUrl,
  CARD_THEMES,
  isValidPostSlug,
  normalizeLatestLimit,
  normalizeLocale,
  normalizeTheme,
  parseBadgeMetric,
} from "../lib/types.ts";
import { registerBlogCardsMcpTools } from "../server/mcp.ts";
import { createBlogCardsPublicRoutes } from "../server/routes.ts";
import { blogCardsSsrPlugin, matchBlogCardPath } from "../ssr.tsx";

function createD1Adapter(sqlite: Database): RinD1Database {
  const makeStatement = (
    query: string,
    bound: readonly unknown[] = [],
  ): RinD1PreparedStatement => ({
    bind(...values: unknown[]) {
      return makeStatement(query, values);
    },
    async first<T = Record<string, unknown>>() {
      const stmt = sqlite.query(query);
      const row = stmt.get(...(bound as never[])) as T | null;
      return row ?? null;
    },
    async all<T = Record<string, unknown>>() {
      const stmt = sqlite.query(query);
      const results = stmt.all(...(bound as never[])) as T[];
      return { results, success: true, meta: {} } as RinD1Result<T>;
    },
    async run() {
      const stmt = sqlite.query(query);
      const info = stmt.run(...(bound as never[]));
      return {
        results: [],
        success: true,
        meta: { changes: info.changes, last_row_id: Number(info.lastInsertRowid) },
      };
    },
  });

  return {
    prepare: (query: string) => makeStatement(query),
    async batch(statements: RinD1PreparedStatement[]) {
      const results: RinD1Result[] = [];
      for (const stmt of statements) results.push(await stmt.all());
      return results;
    },
    async exec(query: string) {
      sqlite.exec(query);
      return { count: 0, duration: 0 };
    },
    async dump() {
      return new ArrayBuffer(0);
    },
  } as unknown as RinD1Database;
}

function seedCoreSchema(sqlite: Database): void {
  sqlite.exec(`
    CREATE TABLE site_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      is_public INTEGER DEFAULT 1
    );
    CREATE TABLE entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL DEFAULT 'post',
      status TEXT NOT NULL DEFAULT 'draft',
      author_id INTEGER NOT NULL DEFAULT 1,
      listed INTEGER NOT NULL DEFAULT 1,
      published_at TEXT,
      created_at TEXT NOT NULL DEFAULT '2026-01-01T00:00:00.000Z',
      password_hash TEXT
    );
    CREATE TABLE entry_translations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entry_id INTEGER NOT NULL,
      locale TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      ai_summary TEXT,
      plain_text TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );
  `);
}

function seedOptionalTables(sqlite: Database): void {
  sqlite.exec(`
    CREATE TABLE entry_stats (
      entry_id INTEGER PRIMARY KEY,
      pv INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entry_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'approved'
    );
    CREATE TABLE friends (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'approved'
    );
    CREATE TABLE tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL
    );
    CREATE TABLE entry_tags (
      entry_id INTEGER NOT NULL,
      tag_id INTEGER NOT NULL,
      PRIMARY KEY (entry_id, tag_id)
    );
  `);
}

function seedSampleData(sqlite: Database, withOptional = true): void {
  seedCoreSchema(sqlite);
  sqlite.exec(`
    INSERT INTO site_settings (key, value_json) VALUES
      ('site.name', '"Rin & <Notes>"'),
      ('site.description', '"Edge writing with \\"zero\\" bloat & fast reads"'),
      ('i18n.config', '{"defaultLocale":"en","enabledLocales":["en","zh-CN"]}');

    INSERT INTO entries (id, slug, type, status, listed, published_at, password_hash) VALUES
      (1, 'hello-edge', 'post', 'published', 1, '2026-06-15T10:00:00.000Z', NULL),
      (2, 'workers-svg', 'post', 'published', 1, '2026-06-18T12:00:00.000Z', NULL),
      (3, 'secret-note', 'post', 'published', 1, '2026-06-19T08:00:00.000Z', 'scrypt$hash'),
      (4, 'draft-post', 'post', 'draft', 1, '2026-06-19T09:00:00.000Z', NULL),
      (5, 'future-post', 'post', 'published', 1, '2099-01-01T00:00:00.000Z', NULL),
      (6, 'xss-test', 'post', 'published', 1, '2026-06-10T00:00:00.000Z', NULL);

    INSERT INTO entry_translations (entry_id, locale, title, summary, plain_text, sort_order) VALUES
      (1, 'en', 'Hello Edge World', 'Building fast sites on Cloudflare Workers.', 'placeholder', 0),
      (1, 'zh-CN', '你好边缘世界', '在 Cloudflare Workers 上构建快速站点。', '测试文本内容', 1),
      (2, 'en', 'Dynamic SVG Cards', 'Zero-table cards for GitHub READMEs.', 'Fast edge SVG generation', 0),
      (3, 'en', 'Protected Post', 'TOP SECRET SUMMARY MUST NOT LEAK', 'TOP SECRET BODY', 0),
      (4, 'en', 'Unpublished Draft', 'Hidden draft', 'Hidden draft', 0),
      (5, 'en', 'Future Post', 'Not yet visible', 'Not yet visible', 0),
      (6, 'en', '<script>alert("xss")</script>', 'Sum & <img src=x onerror=alert(1)>', 'Body', 0);
  `);

  // Replace repeat expression cleanly via update.
  sqlite
    .prepare("UPDATE entry_translations SET plain_text = ? WHERE entry_id = 1 AND locale = 'en'")
    .run("word ".repeat(500));

  if (withOptional) {
    seedOptionalTables(sqlite);
    sqlite.exec(`
      INSERT INTO entry_stats (entry_id, pv) VALUES (1, 1200), (2, 340);
      INSERT INTO comments (entry_id, status) VALUES (1, 'approved'), (1, 'approved'), (2, 'pending');
      INSERT INTO friends (name, status) VALUES ('Alice', 'approved'), ('Bob', 'pending');
      INSERT INTO tags (id, slug, name) VALUES (1, 'edge', 'Edge'), (2, 'svg', 'SVG & <XML>');
      INSERT INTO entry_tags (entry_id, tag_id) VALUES (2, 1), (2, 2);
    `);
  }
}

function createPublicApp(db: RinD1Database) {
  const root = new Router<ServerEnv>();
  root.onError((err, c) => {
    if (err instanceof AppError) {
      return c.json({ error: { code: err.code, message: err.message } }, err.status as never);
    }
    return c.json({ error: { code: "INTERNAL", message: String(err) } }, 500);
  });
  root.use("*", async (c, next) => {
    c.set("rawDb", db as unknown as D1Database);
    c.set("user", null);
    await next();
  });
  root.route("/v1/blog-cards", createBlogCardsPublicRoutes());

  return {
    async request(path: string) {
      return root.fetch(new Request(`https://blog.example.com/v1/blog-cards${path}`));
    },
  };
}

function createSsrHarness(db: RinD1Database) {
  const pages: SsrPageDefinition[] = [];
  const registry: SsrRegistryService = {
    addPage(def) {
      pages.push(def as SsrPageDefinition);
      return () => {};
    },
    addSlot: () => () => {},
    addNavItem: () => () => {},
    addLiveFragment: () => () => {},
    registerEnhancerTrigger: () => () => {},
    extendPageBatch: () => () => {},
    addProseEmbed: () => () => {},
  };

  blogCardsSsrPlugin.apply(
    {
      config: {},
      require: () => registry,
      service: () => registry,
      onDispose: () => {},
    } as never,
    {},
  );

  return {
    async resolve(pathWithQuery: string, preloadedSite: Record<string, unknown> | undefined = {}) {
      const url = new URL(`https://blog.example.com${pathWithQuery}`);
      for (const page of pages) {
        const params = page.match(url.pathname);
        if (!params) continue;
        const ctx: SsrPageMatchContext = {
          path: url.pathname,
          url,
          db,
          site: {},
          preloadedSite,
        };
        return page.load(ctx, params);
      }
      return null;
    },
  };
}

function createMcpHarness(db: RinD1Database) {
  const tools = new Map<string, McpToolDefinition>();
  const service: McpService = {
    registerTool(def) {
      tools.set(def.name, def);
      return () => {
        tools.delete(def.name);
      };
    },
    registerApiTool: () => () => {},
    listTools: () => Array.from(tools.values()),
    async executeTool(name, args, ctx) {
      const tool = tools.get(name);
      if (!tool) return null;
      return tool.execute(args, ctx);
    },
  };

  registerBlogCardsMcpTools(service);

  const ctx: McpToolExecutionContext = {
    origin: "https://blog.example.com",
    headers: new Headers(),
    user: null,
    authMode: "pat",
    sessionId: null,
    rawDb: db,
    internalFetch: async () => new Response("not implemented", { status: 501 }),
  };

  return {
    names: () => Array.from(tools.keys()),
    call: (name: string, args: Record<string, unknown>) => service.executeTool(name, args, ctx),
  };
}

describe("manifest & plugin contract", () => {
  it("declares zero-table manifestVersion 2 with /cards/ workerRoutes and publicReadRoutes", () => {
    expect(manifest.manifestVersion).toBe(2);
    expect(manifest.id).toBe("blog-cards");
    expect((manifest as { affectsPublicSite?: boolean }).affectsPublicSite).toBe(true);
    expect((manifest as { workerRoutes?: string[] }).workerRoutes).toEqual(["/cards/"]);
    expect(manifest.serverCapabilities?.routes).toEqual(["/v1/blog-cards"]);
    expect(manifest.serverCapabilities?.publicReadRoutes).toEqual(["/v1/blog-cards"]);
    expect("migrations" in manifest).toBe(false);
    expect("ownedTables" in manifest).toBe(false);
    expect("styles" in manifest).toBe(false);
  });
});

describe("escaping, formatting, and validation helpers", () => {
  it("strictly escapes XML special chars and strips control chars", () => {
    expect(escapeXml(`<script>alert("x" & 'y')\u0000\u0007</script>`)).toBe(
      "&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;",
    );
    expect(cleanSingleLine("hello\n\t\u0000world")).toBe("hello world");
  });

  it("handles CJK-aware truncation, wrapping, dates, compact numbers, and reading time", () => {
    expect(truncateText("你好世界这是一个很长的标题测试", 10).endsWith("…")).toBe(true);
    expect(wrapTextLines("One two three four five six seven eight nine ten", 18, 2).length).toBe(2);
    expect(formatCompactNumber(999)).toBe("999");
    expect(formatCompactNumber(1250)).toBe("1.3k");
    expect(formatCompactNumber(15400)).toBe("15k");
    expect(formatCompactNumber(2_500_000)).toBe("2.5M");
    expect(formatShortDate("2026-06-18T12:00:00.000Z")).toBe("2026-06-18");
    expect(estimateReadingMinutes("word ".repeat(600))).toBe(3);
    expect(estimateReadingMinutes("字".repeat(800))).toBe(2);
  });

  it("normalizes themes, locales, limits, metrics, slugs, and builds embed snippets", () => {
    expect(normalizeTheme("DARK")).toBe("dark");
    expect(normalizeTheme("unknown")).toBe("light");
    expect(normalizeLocale("zh_cn")).toBe("zh-CN");
    expect(normalizeLocale("zh-TW")).toBe("zh-TW");
    expect(normalizeLocale("ja-JP")).toBe("ja");
    expect(normalizeLatestLimit(0)).toBe(1);
    expect(normalizeLatestLimit(99)).toBe(5);
    expect(normalizeLatestLimit("bad")).toBe(3);
    expect(parseBadgeMetric("VIEWS")).toBe("views");
    expect(parseBadgeMetric("invalid")).toBeNull();
    expect(isValidPostSlug("hello-world")).toBe(true);
    expect(isValidPostSlug("../etc/passwd")).toBe(false);
    expect(isValidPostSlug("a/b")).toBe(false);

    expect(
      buildCardUrl("latest", {
        origin: "https://blog.example.com/",
        theme: "rose",
        lang: "zh-CN",
        limit: 5,
      }),
    ).toBe("https://blog.example.com/cards/latest.svg?theme=rose&lang=zh-CN&limit=5");

    const snippet = buildCardSnippet("profile", {
      origin: "https://blog.example.com",
      theme: "slate",
      alt: `My "Blog" <Card>`,
    });
    expect(snippet.markdown).toContain("https://blog.example.com/cards/profile.svg?theme=slate");
    expect(snippet.html).toContain("&quot;Blog&quot; &lt;Card&gt;");
  });
});

describe("SVG renderers", () => {
  it("renders all 4 themes cleanly without left borders or unescaped XSS", () => {
    for (const theme of CARD_THEMES) {
      const profile = renderProfileCardSvg(
        {
          siteName: `<img onerror=alert(1)>`,
          description: `A & "B" 'C'`,
          host: "blog.example.com",
          stats: { posts: 42, views: 12345, comments: 10, friends: 5 },
          latestPost: {
            slug: "s",
            title: `<script>bad()</script>`,
            publishedAt: "2026-06-18T00:00:00Z",
            readingMinutes: 2,
            isProtected: false,
          },
        },
        theme,
        "en",
      );
      expect(profile.startsWith("<svg ")).toBe(true);
      expect(profile).not.toContain("<script>");
      expect(profile).not.toContain("<img ");
      expect(profile).not.toContain("border-left");
      expect(profile).not.toContain("<circle");
      expect(profile.match(/<rect\b/g)?.length).toBe(1);
      expect(profile).toContain("&lt;script&gt;bad()&lt;/script&gt;");

      const badge = renderBadgeSvg("views", 12345, theme, "zh-CN");
      expect(badge).toContain("阅读");
      expect(badge).toContain("12k");

      const latest = renderLatestCardSvg("Site", [], theme, "ja");
      expect(latest).not.toContain("<circle");
      expect(latest).toContain("公開済みの記事はまだありません");

      const latestWithRows = renderLatestCardSvg(
        "Site",
        [
          {
            slug: "first",
            title: "First Post",
            publishedAt: "2026-06-18T00:00:00Z",
            readingMinutes: 2,
            isProtected: false,
          },
        ],
        theme,
        "en",
      );
      expect(latestWithRows).not.toContain("<circle");
      expect(latestWithRows).toContain(">01</text>");

      const post = renderPostCardSvg(
        "Site",
        {
          slug: "p",
          title: "Title",
          summary: "Secret summary",
          publishedAt: "2026-06-18T00:00:00Z",
          readingMinutes: 4,
          tags: ["Edge", "<Tag>"],
          views: 88,
          isProtected: true,
        },
        theme,
        "en",
      );
      expect(post).not.toContain("<circle");
      expect(post).toContain("Password-protected post");
      expect(post).not.toContain("Secret summary");
      expect(post).toContain("#&lt;Tag&gt;");

      const notFound = renderNotFoundCardSvg(`<bad>`, theme, "en");
      expect(notFound).toContain("404");
      expect(notFound).toContain("&lt;bad&gt;");
    }
  });
});

describe("SSR /cards/* routes & public /v1/blog-cards/* API", () => {
  it("matches /cards/* paths strictly", () => {
    expect(matchBlogCardPath("/cards/profile.svg")).toEqual({ kind: "profile" });
    expect(matchBlogCardPath("/cards/latest.svg")).toEqual({ kind: "latest" });
    expect(matchBlogCardPath("/cards/post/hello-edge.svg")).toEqual({
      kind: "post",
      slug: "hello-edge",
    });
    expect(matchBlogCardPath("/cards/badge/posts.svg")).toEqual({
      kind: "badge",
      metric: "posts",
    });
    expect(matchBlogCardPath("/cards/badge/unknown.svg")).toBeNull();
    expect(matchBlogCardPath("/other/profile.svg")).toBeNull();
  });

  it("serves all 4 SVG endpoints via SSR with required cache and security headers", async () => {
    const sqlite = new Database(":memory:");
    seedSampleData(sqlite, true);
    const db = createD1Adapter(sqlite);
    const ssr = createSsrHarness(db);

    const profile = await ssr.resolve("/cards/profile.svg?theme=dark");
    expect(profile?.rawResponse?.status).toBe(200);
    expect(profile?.rawResponse?.contentType).toBe("image/svg+xml; charset=utf-8");
    expect(profile?.rawResponse?.cacheControl).toBe("public, max-age=300, s-maxage=600");
    expect(profile?.rawResponse?.headers?.["X-Content-Type-Options"]).toBe("nosniff");
    expect(profile?.rawResponse?.body).toContain("Rin &amp; &lt;Notes&gt;");
    expect(profile?.rawResponse?.body).toContain("1.5k"); // 1200 + 340 = 1540 -> 1.5k

    const latest = await ssr.resolve("/cards/latest.svg?limit=3&lang=zh-CN");
    expect(latest?.rawResponse?.status).toBe(200);
    expect(latest?.rawResponse?.body).toContain("最新文章");
    expect(latest?.rawResponse?.body).toContain("你好边缘世界");
    expect(latest?.rawResponse?.body).not.toContain("Unpublished Draft");
    expect(latest?.rawResponse?.body).not.toContain("Future Post");

    const latestTwo = await ssr.resolve("/cards/latest.svg?limit=2&lang=en");
    expect(latestTwo?.rawResponse?.body).toContain("Protected Post");
    expect(latestTwo?.rawResponse?.body).toContain("Dynamic SVG Cards");
    expect(latestTwo?.rawResponse?.body).not.toContain("Hello Edge World");

    const post = await ssr.resolve("/cards/post/workers-svg.svg?theme=rose");
    expect(post?.rawResponse?.status).toBe(200);
    expect(post?.rawResponse?.body).toContain("Dynamic SVG Cards");
    expect(post?.rawResponse?.body).toContain("#Edge");
    expect(post?.rawResponse?.body).toContain("#SVG &amp; &lt;XML&gt;");

    const protectedPost = await ssr.resolve("/cards/post/secret-note.svg");
    expect(protectedPost?.rawResponse?.status).toBe(200);
    expect(protectedPost?.rawResponse?.body).not.toContain("TOP SECRET");
    expect(protectedPost?.rawResponse?.body).toContain("Password-protected post");

    const xssPost = await ssr.resolve("/cards/post/xss-test.svg");
    expect(xssPost?.rawResponse?.status).toBe(200);
    expect(xssPost?.rawResponse?.body).not.toContain("<script>");
    expect(xssPost?.rawResponse?.body).not.toContain("<img ");
    expect(xssPost?.rawResponse?.body).toContain(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;",
    );

    const missingPost = await ssr.resolve("/cards/post/does-not-exist.svg");
    expect(missingPost?.rawResponse?.status).toBe(404);
    expect(missingPost?.rawResponse?.contentType).toBe("image/svg+xml; charset=utf-8");
    expect(missingPost?.rawResponse?.headers?.["X-Content-Type-Options"]).toBe("nosniff");
    expect(missingPost?.rawResponse?.body).toContain("404");

    const commentsBadge = await ssr.resolve("/cards/badge/comments.svg?theme=slate");
    expect(commentsBadge?.rawResponse?.status).toBe(200);
    expect(commentsBadge?.rawResponse?.body).toContain("Comments: 2");

    const friendsBadge = await ssr.resolve("/cards/badge/friends.svg");
    expect(friendsBadge?.rawResponse?.status).toBe(200);
    expect(friendsBadge?.rawResponse?.body).toContain("Friends: 1");
  });

  it("serves identical SVG endpoints and /meta via /v1/blog-cards/* API", async () => {
    const sqlite = new Database(":memory:");
    seedSampleData(sqlite, true);
    const db = createD1Adapter(sqlite);
    const app = createPublicApp(db);

    const profileRes = await app.request("/profile.svg?theme=light");
    expect(profileRes.status).toBe(200);
    expect(profileRes.headers.get("Content-Type")).toBe("image/svg+xml; charset=utf-8");
    expect(profileRes.headers.get("Cache-Control")).toBe("public, max-age=300, s-maxage=600");
    expect(profileRes.headers.get("X-Content-Type-Options")).toBe("nosniff");

    const latestRes = await app.request("/latest.svg?limit=1");
    expect(latestRes.status).toBe(200);
    expect(await latestRes.text()).toContain("Protected Post");

    const postRes = await app.request("/post/hello-edge.svg");
    expect(postRes.status).toBe(200);
    expect(await postRes.text()).toContain("3 min read");

    const missRes = await app.request("/post/no-such-slug.svg");
    expect(missRes.status).toBe(404);
    expect(missRes.headers.get("Content-Type")).toBe("image/svg+xml; charset=utf-8");

    const badBadgeRes = await app.request("/badge/invalid.svg");
    expect(badBadgeRes.status).toBe(404);

    const metaRes = await app.request("/meta");
    expect(metaRes.status).toBe(200);
    const meta = (await metaRes.json()) as {
      stats: { posts: number; views: number; comments: number; friends: number };
      recentPosts: Array<{ slug: string }>;
    };
    expect(meta.stats).toEqual({ posts: 4, views: 1540, comments: 2, friends: 1 });
    expect(meta.recentPosts.length).toBe(4);
  });

  it("fails closed and propagates non-schema DB errors in loadLatestPosts and loadPostCardData", async () => {
    const sqlite = new Database(":memory:");
    seedSampleData(sqlite, true);
    const base = createD1Adapter(sqlite);
    const flakyDb: RinD1Database = {
      prepare: (sql: string) => {
        const stmt = base.prepare(sql);
        if (sql.includes("e.password_hash")) {
          const failStmt = {
            bind: () => failStmt,
            first: async () => {
              throw new Error("D1_ERROR: transient failure");
            },
            all: async () => {
              throw new Error("D1_ERROR: transient failure");
            },
            run: () => stmt.run(),
          };
          return failStmt;
        }
        return stmt;
      },
      batch: (stmts) => base.batch(stmts),
    };

    await expect(loadPostCardData(flakyDb, "secret-note", "en")).rejects.toThrow(
      "D1_ERROR: transient failure",
    );
    await expect(loadLatestPosts(flakyDb, "en", 2)).rejects.toThrow("D1_ERROR: transient failure");

    const app = createPublicApp(flakyDb);
    const postRes = await app.request("/post/secret-note.svg");
    expect(postRes.status).toBe(500);
    expect(await postRes.text()).not.toContain("TOP SECRET");

    const latestRes = await app.request("/latest.svg?limit=2");
    expect(latestRes.status).toBe(500);
    expect(await latestRes.text()).not.toContain("TOP SECRET");

    // Missing table errors still default cleanly to [] / null
    const emptyDb = createD1Adapter(new Database(":memory:"));
    expect(await loadLatestPosts(emptyDb, "en", 3)).toEqual([]);
    expect(await loadPostCardData(emptyDb, "secret-note", "en")).toBeNull();
  });

  it("queries site_settings only once per profile card request and reuses SSR preloadedSite", async () => {
    const sqlite = new Database(":memory:");
    seedSampleData(sqlite, true);
    const base = createD1Adapter(sqlite);
    let siteSettingsQueries = 0;
    const countingDb: RinD1Database = {
      prepare: (sql: string) => {
        if (sql.includes("site_settings")) {
          siteSettingsQueries += 1;
        }
        return base.prepare(sql);
      },
      batch: (stmts) => base.batch(stmts),
    };

    // Public API route: loadSiteCardInfo should be queried exactly once
    const app = createPublicApp(countingDb);
    const apiRes = await app.request("/profile.svg?theme=dark");
    expect(apiRes.status).toBe(200);
    expect(await apiRes.text()).toContain("Rin &amp; &lt;Notes&gt;");
    expect(siteSettingsQueries).toBe(1);

    // SSR without preloadedSite: queried once
    siteSettingsQueries = 0;
    const ssr = createSsrHarness(countingDb);
    const ssrNoPreload = await ssr.resolve("/cards/profile.svg", undefined);
    expect(ssrNoPreload?.rawResponse?.status).toBe(200);
    expect(ssrNoPreload?.rawResponse?.body).toContain("Rin &amp; &lt;Notes&gt;");
    expect(siteSettingsQueries).toBe(1);

    // SSR with preloadedSite: zero site_settings queries
    siteSettingsQueries = 0;
    const ssrPreloaded = await ssr.resolve("/cards/profile.svg", {
      siteName: "Preloaded Blog",
      siteDescription: "Cached edge description",
      i18n: { defaultLocale: "zh-CN" },
    });
    expect(ssrPreloaded?.rawResponse?.status).toBe(200);
    expect(ssrPreloaded?.rawResponse?.body).toContain("Preloaded Blog");
    expect(ssrPreloaded?.rawResponse?.body).toContain("Cached edge description");
    expect(siteSettingsQueries).toBe(0);
  });

  it("degrades gracefully to 0 without warning when optional plugin tables are absent (zero-table resilience)", async () => {
    const sqlite = new Database(":memory:");
    seedSampleData(sqlite, false); // No entry_stats, comments, friends, tags, entry_tags
    const db = createD1Adapter(sqlite);
    const app = createPublicApp(db);

    const warnings: unknown[][] = [];
    const origWarn = console.warn;
    console.warn = (...args: unknown[]) => {
      warnings.push(args);
    };
    try {
      const metaRes = await app.request("/meta");
      expect(metaRes.status).toBe(200);
      const meta = (await metaRes.json()) as {
        stats: { posts: number; views: number; comments: number; friends: number };
      };
      expect(meta.stats).toEqual({ posts: 4, views: 0, comments: 0, friends: 0 });

      const viewsBadge = await app.request("/badge/views.svg");
      expect(viewsBadge.status).toBe(200);
      expect(await viewsBadge.text()).toContain("Views: 0");

      const postRes = await app.request("/post/workers-svg.svg");
      expect(postRes.status).toBe(200);
      expect(await postRes.text()).toContain("Dynamic SVG Cards");

      expect(warnings).toEqual([]);
    } finally {
      console.warn = origWarn;
    }
  });

  it("logs console.warn on unexpected DB errors in query helpers instead of silently swallowing", async () => {
    const sqlite = new Database(":memory:");
    seedSampleData(sqlite, true);
    const base = createD1Adapter(sqlite);
    const makeErrorDb = (matchSql: (sql: string) => boolean, message: string): RinD1Database => ({
      prepare: (sql: string) => {
        const stmt = base.prepare(sql);
        if (matchSql(sql)) {
          const failStmt = {
            bind: () => failStmt,
            first: async () => {
              throw new Error(message);
            },
            all: async () => {
              throw new Error(message);
            },
            run: () => stmt.run(),
          };
          return failStmt;
        }
        return stmt;
      },
      batch: (stmts) => base.batch(stmts),
    });

    const warnings: unknown[][] = [];
    const origWarn = console.warn;
    console.warn = (...args: unknown[]) => {
      warnings.push(args);
    };
    try {
      // 1. queryScalarCount (entry_stats, comments, friends) + loadBlogCardStats (entries count)
      const statsDb = makeErrorDb(
        (sql) => sql.includes("COUNT(*)") || sql.includes("SUM(pv)"),
        "D1_ERROR: quota exceeded",
      );
      const stats = await loadBlogCardStats(statsDb);
      expect(stats).toEqual({ posts: 0, views: 0, comments: 0, friends: 0 });
      expect(warnings.length).toBe(4);
      expect(warnings.every((entry) => String(entry[0]).includes("[blog-cards] Failed"))).toBe(
        true,
      );

      // 2. loadSiteCardInfo
      warnings.length = 0;
      const siteDb = makeErrorDb((sql) => sql.includes("site_settings"), "D1_ERROR: timeout");
      const site = await loadSiteCardInfo(siteDb);
      expect(site).toEqual({
        name: "Rin",
        description: "A fast, modular edge blog",
        defaultLocale: "en",
      });
      expect(warnings.length).toBe(1);
      expect(String(warnings[0]?.[0])).toContain("loading site card info");

      // 3. querySingleEntryViews + queryPostTags
      warnings.length = 0;
      const postDb = makeErrorDb(
        (sql) => sql.includes("FROM entry_stats") || sql.includes("FROM entry_tags"),
        "D1_ERROR: connection reset",
      );
      const post = await loadPostCardData(postDb, "workers-svg", "en");
      expect(post).not.toBeNull();
      expect(post?.views).toBe(0);
      expect(post?.tags).toEqual([]);
      expect(warnings.length).toBe(2);
      expect(warnings.some((entry) => String(entry[0]).includes("querying entry views"))).toBe(
        true,
      );
      expect(warnings.some((entry) => String(entry[0]).includes("querying post tags"))).toBe(true);
    } finally {
      console.warn = origWarn;
    }
  });

  it("survives an empty database with zero tables", async () => {
    const sqlite = new Database(":memory:");
    const db = createD1Adapter(sqlite);
    const app = createPublicApp(db);

    const profileRes = await app.request("/profile.svg");
    expect(profileRes.status).toBe(200);
    expect(await profileRes.text()).toContain("Rin");

    const missingPost = await app.request("/post/anything.svg");
    expect(missingPost.status).toBe(404);
  });
});

describe("MCP tool", () => {
  it("registers get_blog_card_snippets and returns Markdown + HTML embeds", async () => {
    const sqlite = new Database(":memory:");
    seedSampleData(sqlite, true);
    const db = createD1Adapter(sqlite);
    const mcp = createMcpHarness(db);

    expect(mcp.names()).toEqual(["get_blog_card_snippets"]);

    const res = await mcp.call("get_blog_card_snippets", {
      theme: "dark",
      lang: "zh-CN",
      limit: 4,
      slug: "workers-svg",
      metric: "views",
    });

    expect(res?.isError).toBeUndefined();
    const data = res?.data as {
      siteName: string;
      profile: { url: string; markdown: string; html: string };
      latest: { url: string; markdown: string; html: string };
      post: { url: string; markdown: string; html: string };
      selectedBadge: { url: string; markdown: string; html: string };
      badges: Record<string, { url: string }>;
    };

    expect(data.siteName).toBe("Rin & <Notes>");
    expect(data.profile.url).toBe(
      "https://blog.example.com/cards/profile.svg?theme=dark&lang=zh-CN",
    );
    expect(data.latest.url).toBe(
      "https://blog.example.com/cards/latest.svg?theme=dark&lang=zh-CN&limit=4",
    );
    expect(data.post.url).toBe(
      "https://blog.example.com/cards/post/workers-svg.svg?theme=dark&lang=zh-CN",
    );
    expect(data.selectedBadge.url).toBe(
      "https://blog.example.com/cards/badge/views.svg?theme=dark&lang=zh-CN",
    );
    expect(Object.keys(data.badges).sort()).toEqual(["comments", "friends", "posts", "views"]);
    expect(data.profile.markdown.startsWith("![")).toBe(true);
    expect(data.profile.html.startsWith("<img ")).toBe(true);
  });
});

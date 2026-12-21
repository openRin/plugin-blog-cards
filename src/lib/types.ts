export const CARD_THEMES = ["light", "dark", "rose", "slate"] as const;
export type CardThemeName = (typeof CARD_THEMES)[number];

export const CARD_KINDS = ["profile", "latest", "post", "badge"] as const;
export type CardKind = (typeof CARD_KINDS)[number];

export const BADGE_METRICS = ["posts", "views", "comments", "friends"] as const;
export type BadgeMetric = (typeof BADGE_METRICS)[number];

export const CARD_LOCALES = ["en", "zh-CN", "zh-TW", "ja"] as const;
export type CardLocale = (typeof CARD_LOCALES)[number];

export const DEFAULT_LATEST_LIMIT = 3;
export const MIN_LATEST_LIMIT = 1;
export const MAX_LATEST_LIMIT = 5;

export const SVG_CONTENT_TYPE = "image/svg+xml; charset=utf-8";
export const SVG_CACHE_CONTROL = "public, max-age=300, s-maxage=600";
export const SVG_NOT_FOUND_CACHE_CONTROL = "public, max-age=60, s-maxage=120";
export const SVG_CSP = "default-src 'none'; style-src 'unsafe-inline'";

export interface BlogCardStats {
  readonly posts: number;
  readonly views: number;
  readonly comments: number;
  readonly friends: number;
}

export interface SiteCardInfo {
  readonly name: string;
  readonly description: string;
  readonly defaultLocale: CardLocale;
}

export interface LatestPostItem {
  readonly slug: string;
  readonly title: string;
  readonly publishedAt: string | null;
  readonly readingMinutes: number;
  readonly isProtected: boolean;
}

export interface PostCardData {
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly publishedAt: string | null;
  readonly readingMinutes: number;
  readonly tags: readonly string[];
  readonly views: number;
  readonly isProtected: boolean;
}

export interface ProfileCardData {
  readonly siteName: string;
  readonly description: string;
  readonly host: string;
  readonly stats: BlogCardStats;
  readonly latestPost: LatestPostItem | null;
}

export interface BlogCardMetaResponse {
  readonly siteName: string;
  readonly siteDescription: string;
  readonly defaultLocale: CardLocale;
  readonly stats: BlogCardStats;
  readonly recentPosts: ReadonlyArray<{
    readonly slug: string;
    readonly title: string;
  }>;
}

export interface CardSnippetOptions {
  readonly origin: string;
  readonly useApiFallback?: boolean;
  readonly theme?: CardThemeName;
  readonly lang?: CardLocale;
  readonly limit?: number;
  readonly slug?: string;
  readonly metric?: BadgeMetric;
}

export interface CardSnippetBundle {
  readonly url: string;
  readonly markdown: string;
  readonly html: string;
  readonly alt: string;
}

export function normalizeTheme(raw: string | null | undefined): CardThemeName {
  if (!raw) return "light";
  const value = raw.trim().toLowerCase();
  if ((CARD_THEMES as readonly string[]).includes(value)) {
    return value as CardThemeName;
  }
  return "light";
}

export function normalizeLocale(
  raw: string | null | undefined,
  fallback: CardLocale = "en",
): CardLocale {
  if (!raw) return fallback;
  const value = raw.trim().toLowerCase();
  if (value === "zh" || value === "zh-cn" || value === "zh_cn") return "zh-CN";
  if (value === "zh-tw" || value === "zh_tw" || value === "zh-hk" || value === "zh-hant") {
    return "zh-TW";
  }
  if (value === "ja" || value === "ja-jp" || value === "ja_jp") return "ja";
  if (value === "en" || value === "en-us" || value === "en_us" || value === "en-gb") return "en";
  return fallback;
}

export function normalizeLatestLimit(raw: string | number | null | undefined): number {
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(num)) return DEFAULT_LATEST_LIMIT;
  return Math.min(MAX_LATEST_LIMIT, Math.max(MIN_LATEST_LIMIT, Math.floor(num)));
}

export function parseBadgeMetric(raw: string | null | undefined): BadgeMetric | null {
  if (!raw) return null;
  const value = raw.trim().toLowerCase();
  if ((BADGE_METRICS as readonly string[]).includes(value)) {
    return value as BadgeMetric;
  }
  return null;
}

export function isValidPostSlug(raw: string): boolean {
  if (!raw || raw.length > 200) return false;
  if (raw.includes("/") || raw.includes("\\") || raw.includes("..") || raw.includes("\0")) {
    return false;
  }
  return true;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function sanitizeOrigin(origin: string): string {
  const trimmed = origin.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
    return parsed.origin;
  } catch {
    return "";
  }
}

export function buildCardUrl(kind: CardKind, options: CardSnippetOptions): string {
  const origin = sanitizeOrigin(options.origin);
  const prefix = options.useApiFallback ? "/api/v1/blog-cards" : "/cards";
  const theme = normalizeTheme(options.theme);
  const params = new URLSearchParams();

  if (theme !== "light") {
    params.set("theme", theme);
  }
  if (options.lang) {
    params.set("lang", options.lang);
  }

  let path: string;
  switch (kind) {
    case "profile":
      path = `${prefix}/profile.svg`;
      break;
    case "latest": {
      path = `${prefix}/latest.svg`;
      const limit = normalizeLatestLimit(options.limit);
      if (limit !== DEFAULT_LATEST_LIMIT) {
        params.set("limit", String(limit));
      }
      break;
    }
    case "post": {
      const slug = (options.slug ?? "").trim() || "hello-world";
      path = `${prefix}/post/${encodeURIComponent(slug)}.svg`;
      break;
    }
    case "badge": {
      const metric = parseBadgeMetric(options.metric) ?? "posts";
      path = `${prefix}/badge/${metric}.svg`;
      break;
    }
  }

  const query = params.toString();
  return `${origin}${path}${query ? `?${query}` : ""}`;
}

export function buildCardSnippet(
  kind: CardKind,
  options: CardSnippetOptions & { readonly alt?: string },
): CardSnippetBundle {
  const url = buildCardUrl(kind, options);
  const defaultAlt =
    kind === "profile"
      ? "Blog Profile Card"
      : kind === "latest"
        ? "Latest Blog Posts"
        : kind === "post"
          ? `Blog Post: ${(options.slug ?? "").trim() || "post"}`
          : `Blog ${parseBadgeMetric(options.metric) ?? "posts"} Badge`;
  const alt = (options.alt?.trim() || defaultAlt).replace(/[\r\n]/g, " ");
  const mdAlt = alt.replaceAll("[", "\\[").replaceAll("]", "\\]");
  const markdown = `![${mdAlt}](${url})`;
  const html = `<img src="${escapeHtmlAttr(url)}" alt="${escapeHtmlAttr(alt)}" loading="lazy" />`;
  return { url, markdown, html, alt };
}

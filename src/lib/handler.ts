import type { RinD1Database } from "@openrin/contracts";
import {
  loadBlogCardStats,
  loadLatestPosts,
  loadPostCardData,
  loadProfileCardData,
  loadSiteCardInfo,
} from "./queries.ts";
import {
  renderBadgeSvg,
  renderLatestCardSvg,
  renderNotFoundCardSvg,
  renderPostCardSvg,
  renderProfileCardSvg,
} from "./svg-cards.ts";
import {
  isValidPostSlug,
  normalizeLatestLimit,
  normalizeLocale,
  normalizeTheme,
  parseBadgeMetric,
  type SiteCardInfo,
  SVG_CACHE_CONTROL,
  SVG_CONTENT_TYPE,
  SVG_CSP,
  SVG_NOT_FOUND_CACHE_CONTROL,
} from "./types.ts";

export interface SvgPayload {
  readonly svg: string;
  readonly status: 200 | 404;
  readonly cacheControl: string;
  readonly headers: Record<string, string>;
}

function makeSvgPayload(svg: string, status: 200 | 404 = 200): SvgPayload {
  return {
    svg,
    status,
    cacheControl: status === 200 ? SVG_CACHE_CONTROL : SVG_NOT_FOUND_CACHE_CONTROL,
    headers: {
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": SVG_CSP,
    },
  };
}

export function toSvgResponse(payload: SvgPayload): Response {
  return new Response(payload.svg, {
    status: payload.status,
    headers: {
      "Content-Type": SVG_CONTENT_TYPE,
      "Cache-Control": payload.cacheControl,
      ...payload.headers,
    },
  });
}

export async function resolveProfileCardSvg(
  db: RinD1Database,
  url: URL,
  preloadedSite?: SiteCardInfo,
): Promise<SvgPayload> {
  const theme = normalizeTheme(url.searchParams.get("theme"));
  const site = preloadedSite ?? (await loadSiteCardInfo(db));
  const locale = normalizeLocale(url.searchParams.get("lang"), site.defaultLocale);
  const data = await loadProfileCardData(db, locale, url.host, site);
  return makeSvgPayload(renderProfileCardSvg(data, theme, locale), 200);
}

export async function resolveLatestCardSvg(
  db: RinD1Database,
  url: URL,
  preloadedSite?: SiteCardInfo,
): Promise<SvgPayload> {
  const theme = normalizeTheme(url.searchParams.get("theme"));
  const limit = normalizeLatestLimit(url.searchParams.get("limit"));
  const site = preloadedSite ?? (await loadSiteCardInfo(db));
  const locale = normalizeLocale(url.searchParams.get("lang"), site.defaultLocale);
  const posts = await loadLatestPosts(db, locale, limit);
  return makeSvgPayload(renderLatestCardSvg(site.name, posts, theme, locale), 200);
}

export async function resolvePostCardSvg(
  db: RinD1Database,
  rawSlug: string,
  url: URL,
  preloadedSite?: SiteCardInfo,
): Promise<SvgPayload> {
  const theme = normalizeTheme(url.searchParams.get("theme"));
  const site = preloadedSite ?? (await loadSiteCardInfo(db));
  const locale = normalizeLocale(url.searchParams.get("lang"), site.defaultLocale);

  if (!isValidPostSlug(rawSlug)) {
    return makeSvgPayload(renderNotFoundCardSvg(rawSlug, theme, locale), 404);
  }

  const post = await loadPostCardData(db, rawSlug, locale);
  if (!post) {
    return makeSvgPayload(renderNotFoundCardSvg(rawSlug, theme, locale), 404);
  }

  return makeSvgPayload(renderPostCardSvg(site.name, post, theme, locale), 200);
}

export async function resolveBadgeCardSvg(
  db: RinD1Database,
  rawMetric: string,
  url: URL,
  preloadedSite?: SiteCardInfo,
): Promise<SvgPayload | null> {
  const metric = parseBadgeMetric(rawMetric);
  if (!metric) return null;

  const theme = normalizeTheme(url.searchParams.get("theme"));
  const site = preloadedSite ?? (await loadSiteCardInfo(db));
  const locale = normalizeLocale(url.searchParams.get("lang"), site.defaultLocale);
  const stats = await loadBlogCardStats(db);
  return makeSvgPayload(renderBadgeSvg(metric, stats[metric], theme, locale), 200);
}

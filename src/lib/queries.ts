import type { RinD1Database } from "@openrin/contracts";
import { cleanSingleLine, estimateReadingMinutes } from "./escape.ts";
import {
  type BlogCardMetaResponse,
  type BlogCardStats,
  type CardLocale,
  type LatestPostItem,
  normalizeLatestLimit,
  normalizeLocale,
  type PostCardData,
  type ProfileCardData,
  type SiteCardInfo,
} from "./types.ts";

interface SettingRow {
  readonly key: string;
  readonly value_json: string;
}

interface EntryListRow {
  readonly id: number;
  readonly slug: string;
  readonly published_at: string | null;
  readonly created_at: string | null;
  readonly password_hash?: string | null;
  readonly title: string | null;
  readonly plain_text: string | null;
}

interface EntryDetailRow extends EntryListRow {
  readonly summary: string | null;
  readonly ai_summary: string | null;
}

function localizedCol(column: string, fallback: string): string {
  return `COALESCE(
    (SELECT t.${column} FROM entry_translations t WHERE t.entry_id = e.id AND t.locale = ? LIMIT 1),
    (SELECT t.${column} FROM entry_translations t WHERE t.entry_id = e.id ORDER BY t.sort_order ASC, t.id ASC LIMIT 1),
    ${fallback}
  ) AS ${column}`;
}

function safeParseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function isMissingTableError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return /no such table/i.test(message);
}

function warnIfUnexpectedDbError(context: string, err: unknown): void {
  if (!isMissingTableError(err)) {
    console.warn(`[blog-cards] Failed ${context}:`, err);
  }
}

async function queryScalarCount(db: RinD1Database, sql: string): Promise<number> {
  try {
    const row = await db.prepare(sql).first<{ total: number | null }>();
    const num = Number(row?.total ?? 0);
    return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
  } catch (err) {
    warnIfUnexpectedDbError(`querying scalar count (${sql})`, err);
    return 0;
  }
}

async function querySingleEntryViews(db: RinD1Database, entryId: number): Promise<number> {
  try {
    const row = await db
      .prepare("SELECT pv FROM entry_stats WHERE entry_id = ? LIMIT 1")
      .bind(entryId)
      .first<{ pv: number | null }>();
    const num = Number(row?.pv ?? 0);
    return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
  } catch (err) {
    warnIfUnexpectedDbError(`querying entry views for entry ${entryId}`, err);
    return 0;
  }
}

async function queryPostTags(db: RinD1Database, entryId: number): Promise<string[]> {
  try {
    const res = await db
      .prepare(
        `SELECT t.name FROM entry_tags et
         INNER JOIN tags t ON t.id = et.tag_id
         WHERE et.entry_id = ? ORDER BY t.name ASC LIMIT 4`,
      )
      .bind(entryId)
      .all<{ name: string }>();
    return (res.results ?? [])
      .map((row) => cleanSingleLine(row.name))
      .filter((name) => name.length > 0);
  } catch (err) {
    warnIfUnexpectedDbError(`querying post tags for entry ${entryId}`, err);
    return [];
  }
}

export function extractSiteCardInfo(raw: unknown): SiteCardInfo | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const record = raw as Record<string, unknown>;
  const name = typeof record.siteName === "string" ? cleanSingleLine(record.siteName) : "";
  if (!name) return undefined;
  const description =
    (typeof record.siteDescription === "string" ? cleanSingleLine(record.siteDescription) : "") ||
    "A fast, modular edge blog";
  const i18n = record.i18n;
  const rawLocale =
    i18n && typeof i18n === "object" && "defaultLocale" in i18n
      ? (i18n as { defaultLocale?: unknown }).defaultLocale
      : undefined;
  return {
    name,
    description,
    defaultLocale: normalizeLocale(typeof rawLocale === "string" ? rawLocale : undefined, "en"),
  };
}

export async function loadSiteCardInfo(db: RinD1Database): Promise<SiteCardInfo> {
  try {
    const res = await db
      .prepare(
        "SELECT key, value_json FROM site_settings WHERE key IN ('site.name', 'site.description', 'i18n.config')",
      )
      .all<SettingRow>();
    const map = new Map((res.results ?? []).map((row) => [row.key, row.value_json]));
    const name = cleanSingleLine(safeParseJson<unknown>(map.get("site.name"), "Rin")) || "Rin";
    const description =
      cleanSingleLine(
        safeParseJson<unknown>(map.get("site.description"), "A fast, modular edge blog"),
      ) || "A fast, modular edge blog";
    const i18nConfig = safeParseJson<{ defaultLocale?: string }>(map.get("i18n.config"), {});
    return { name, description, defaultLocale: normalizeLocale(i18nConfig?.defaultLocale, "en") };
  } catch (err) {
    warnIfUnexpectedDbError("loading site card info", err);
    return { name: "Rin", description: "A fast, modular edge blog", defaultLocale: "en" };
  }
}

export async function loadBlogCardStats(db: RinD1Database): Promise<BlogCardStats> {
  const nowIso = new Date().toISOString();
  const [posts, views, comments, friends] = await Promise.all([
    (async () => {
      try {
        const row = await db
          .prepare(
            `SELECT COUNT(*) AS total FROM entries
             WHERE type = 'post' AND status = 'published' AND listed = 1
               AND (published_at IS NULL OR published_at <= ?)`,
          )
          .bind(nowIso)
          .first<{ total: number | null }>();
        const num = Number(row?.total ?? 0);
        return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
      } catch (err) {
        warnIfUnexpectedDbError("querying published post count", err);
        return 0;
      }
    })(),
    queryScalarCount(db, "SELECT COALESCE(SUM(pv), 0) AS total FROM entry_stats"),
    queryScalarCount(db, "SELECT COUNT(*) AS total FROM comments WHERE status = 'approved'"),
    queryScalarCount(db, "SELECT COUNT(*) AS total FROM friends WHERE status = 'approved'"),
  ]);
  return { posts, views, comments, friends };
}

export async function loadLatestPosts(
  db: RinD1Database,
  locale: CardLocale,
  rawLimit: number,
): Promise<LatestPostItem[]> {
  const limit = Math.max(1, Math.min(10, Math.floor(rawLimit)));
  const nowIso = new Date().toISOString();

  let rows: EntryListRow[];
  try {
    const sql = `SELECT e.id, e.slug, e.published_at, e.created_at, e.password_hash,
        ${localizedCol("title", "e.slug")},
        ${localizedCol("plain_text", "''")}
      FROM entries e
      WHERE e.type = 'post' AND e.status = 'published' AND e.listed = 1
        AND (e.published_at IS NULL OR e.published_at <= ?)
      ORDER BY COALESCE(e.published_at, e.created_at) DESC, e.id DESC
      LIMIT ?`;
    const res = await db.prepare(sql).bind(locale, locale, nowIso, limit).all<EntryListRow>();
    rows = res.results ?? [];
  } catch (err) {
    if (isMissingTableError(err)) {
      return [];
    }
    throw err;
  }

  return rows.map((row) => {
    const isProtected = Boolean(row.password_hash && row.password_hash.length > 0);
    return {
      slug: row.slug,
      title: cleanSingleLine(row.title) || row.slug,
      publishedAt: row.published_at ?? row.created_at ?? null,
      readingMinutes: isProtected ? 1 : estimateReadingMinutes(row.plain_text),
      isProtected,
    };
  });
}

export async function loadPostCardData(
  db: RinD1Database,
  slug: string,
  locale: CardLocale,
): Promise<PostCardData | null> {
  const nowIso = new Date().toISOString();

  let row: EntryDetailRow | null;
  try {
    const sql = `SELECT e.id, e.slug, e.published_at, e.created_at, e.password_hash,
        ${localizedCol("title", "e.slug")},
        ${localizedCol("summary", "''")},
        ${localizedCol("ai_summary", "''")},
        ${localizedCol("plain_text", "''")}
      FROM entries e
      WHERE e.slug = ? AND e.type = 'post' AND e.status = 'published'
        AND (e.published_at IS NULL OR e.published_at <= ?)
      LIMIT 1`;
    row = await db
      .prepare(sql)
      .bind(locale, locale, locale, locale, slug, nowIso)
      .first<EntryDetailRow>();
  } catch (err) {
    if (isMissingTableError(err)) {
      return null;
    }
    throw err;
  }

  if (!row) return null;

  const isProtected = Boolean(row.password_hash && row.password_hash.length > 0);
  const [tags, views] = await Promise.all([
    queryPostTags(db, row.id),
    querySingleEntryViews(db, row.id),
  ]);
  const summary = isProtected
    ? ""
    : cleanSingleLine(row.summary) ||
      cleanSingleLine(row.ai_summary) ||
      cleanSingleLine(row.plain_text);

  return {
    slug: row.slug,
    title: cleanSingleLine(row.title) || row.slug,
    summary,
    publishedAt: row.published_at ?? row.created_at ?? null,
    readingMinutes: isProtected ? 1 : estimateReadingMinutes(row.plain_text),
    tags,
    views,
    isProtected,
  };
}

export async function loadProfileCardData(
  db: RinD1Database,
  locale: CardLocale,
  host: string,
  preloadedSite?: SiteCardInfo,
): Promise<ProfileCardData> {
  const [site, stats, latestList] = await Promise.all([
    preloadedSite ? Promise.resolve(preloadedSite) : loadSiteCardInfo(db),
    loadBlogCardStats(db),
    loadLatestPosts(db, locale, 1),
  ]);
  return {
    siteName: site.name,
    description: site.description,
    host: cleanSingleLine(host),
    stats,
    latestPost: latestList[0] ?? null,
  };
}

export async function loadBlogCardMeta(
  db: RinD1Database,
  preferredLocale?: CardLocale,
): Promise<BlogCardMetaResponse> {
  const site = await loadSiteCardInfo(db);
  const effectiveLocale = preferredLocale ?? site.defaultLocale;
  const [stats, recent] = await Promise.all([
    loadBlogCardStats(db),
    loadLatestPosts(db, effectiveLocale, 10),
  ]);
  return {
    siteName: site.name,
    siteDescription: site.description,
    defaultLocale: site.defaultLocale,
    stats,
    recentPosts: recent.map((post) => ({ slug: post.slug, title: post.title })),
  };
}

export { normalizeLatestLimit };

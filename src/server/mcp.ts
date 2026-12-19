import type { Disposer } from "@openrin/plugin-kernel";
import type { McpService } from "@openrin/plugin-kernel/server";
import { loadSiteCardInfo } from "../lib/queries.ts";
import {
  BADGE_METRICS,
  buildCardSnippet,
  CARD_LOCALES,
  CARD_THEMES,
  MAX_LATEST_LIMIT,
  MIN_LATEST_LIMIT,
  normalizeLatestLimit,
  normalizeLocale,
  normalizeTheme,
  parseBadgeMetric,
} from "../lib/types.ts";

function asOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}

export function registerBlogCardsMcpTools(mcp: McpService): Disposer[] {
  const disposers: Disposer[] = [];

  disposers.push(
    mcp.registerTool({
      name: "get_blog_card_snippets",
      description:
        "Generate ready-to-paste direct URLs, Markdown, and HTML embed snippets for OpenRin dynamic SVG blog cards (profile, latest, post, and metric badges).",
      mutating: false,
      anyPermissions: [],
      inputSchema: {
        type: "object",
        properties: {
          theme: {
            type: "string",
            enum: [...CARD_THEMES],
            default: "light",
            description: "SVG card color theme (light, dark, rose, or slate).",
          },
          lang: {
            type: "string",
            enum: [...CARD_LOCALES],
            description: "Optional display locale for labels inside the SVG cards.",
          },
          limit: {
            type: "integer",
            minimum: MIN_LATEST_LIMIT,
            maximum: MAX_LATEST_LIMIT,
            default: 3,
            description: "Number of posts shown in latest.svg (1-5).",
          },
          slug: {
            type: "string",
            description: "Optional post slug for post/:slug.svg preview snippet.",
          },
          metric: {
            type: "string",
            enum: [...BADGE_METRICS],
            description: "Optional badge metric to highlight (posts, views, comments, friends).",
          },
          useApiFallback: {
            type: "boolean",
            default: false,
            description: "Use /api/v1/blog-cards/* instead of /cards/* paths.",
          },
        },
        additionalProperties: false,
      },
      async execute(args, ctx) {
        const site = await loadSiteCardInfo(ctx.rawDb);
        const origin = ctx.origin || "";
        const theme = normalizeTheme(asOptionalString(args.theme));
        const langArg = asOptionalString(args.lang);
        const lang = langArg ? normalizeLocale(langArg, site.defaultLocale) : undefined;
        const limit = normalizeLatestLimit(
          typeof args.limit === "number" ? args.limit : undefined,
        );
        const slug = asOptionalString(args.slug);
        const metric = parseBadgeMetric(asOptionalString(args.metric)) ?? undefined;
        const useApiFallback = args.useApiFallback === true;

        const baseOpts = { origin, theme, lang, useApiFallback };

        const badges = Object.fromEntries(
          BADGE_METRICS.map((m) => [
            m,
            buildCardSnippet("badge", {
              ...baseOpts,
              metric: m,
              alt: `${site.name} ${m}`,
            }),
          ]),
        );

        return {
          data: {
            siteName: site.name,
            theme,
            lang: lang ?? site.defaultLocale,
            profile: buildCardSnippet("profile", {
              ...baseOpts,
              alt: `${site.name} Blog Profile`,
            }),
            latest: buildCardSnippet("latest", {
              ...baseOpts,
              limit,
              alt: `${site.name} Latest Posts`,
            }),
            post: slug
              ? buildCardSnippet("post", {
                  ...baseOpts,
                  slug,
                  alt: `${site.name} - ${slug}`,
                })
              : null,
            selectedBadge: metric ? badges[metric] : null,
            badges,
          },
        };
      },
    }),
  );

  return disposers;
}

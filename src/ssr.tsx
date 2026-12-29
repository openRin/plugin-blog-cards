/** @jsxImportSource @openrin/jsx */
import { defineSsrPlugin, type SsrRegistryService } from "@openrin/plugin-kernel/ssr";
import {
  resolveBadgeCardSvg,
  resolveLatestCardSvg,
  resolvePostCardSvg,
  resolveProfileCardSvg,
} from "./lib/handler.ts";
import { extractSiteCardInfo } from "./lib/queries.ts";
import { parseBadgeMetric, SVG_CONTENT_TYPE } from "./lib/types.ts";

export type MatchedCardRoute =
  | { readonly kind: "profile" }
  | { readonly kind: "latest" }
  | { readonly kind: "post"; readonly slug: string }
  | { readonly kind: "badge"; readonly metric: string };

const POST_CARD_REGEX = /^\/cards\/post\/([^/]+)\.svg$/;
const BADGE_CARD_REGEX = /^\/cards\/badge\/([^/]+)\.svg$/;

export function matchBlogCardPath(path: string): Record<string, string> | null {
  if (path === "/cards/profile.svg") {
    return { kind: "profile" };
  }
  if (path === "/cards/latest.svg") {
    return { kind: "latest" };
  }

  const postMatch = path.match(POST_CARD_REGEX);
  if (postMatch?.[1]) {
    let decoded: string;
    try {
      decoded = decodeURIComponent(postMatch[1]);
    } catch {
      return { kind: "post", slug: "" };
    }
    return { kind: "post", slug: decoded };
  }

  const badgeMatch = path.match(BADGE_CARD_REGEX);
  if (badgeMatch?.[1]) {
    let decoded: string;
    try {
      decoded = decodeURIComponent(badgeMatch[1]);
    } catch {
      return null;
    }
    if (!parseBadgeMetric(decoded)) return null;
    return { kind: "badge", metric: decoded };
  }

  return null;
}

export const blogCardsSsrPlugin = defineSsrPlugin({
  id: "blog-cards",
  inject: ["ssr"],
  apply(ctx) {
    const ssr = ctx.require("ssr") as SsrRegistryService;

    ctx.onDispose(
      ssr.addPage<{ kind: string }>({
        id: "blog-cards-svg",
        priority: 10,
        match: matchBlogCardPath,
        async load({ db, url, preloadedSite }, params) {
          const kind = params.kind ?? "";
          const preloaded = extractSiteCardInfo(preloadedSite);
          let payload = null;

          switch (kind) {
            case "profile":
              payload = await resolveProfileCardSvg(db, url, preloaded);
              break;
            case "latest":
              payload = await resolveLatestCardSvg(db, url, preloaded);
              break;
            case "post":
              payload = await resolvePostCardSvg(db, params.slug ?? "", url, preloaded);
              break;
            case "badge":
              payload = await resolveBadgeCardSvg(db, params.metric ?? "", url, preloaded);
              break;
          }

          if (!payload) return null;

          return {
            data: { kind },
            rawResponse: {
              body: payload.svg,
              contentType: SVG_CONTENT_TYPE,
              status: payload.status,
              cacheControl: payload.cacheControl,
              headers: payload.headers,
            },
          };
        },
        render() {
          return null;
        },
      }),
    );
  },
});

export default blogCardsSsrPlugin;

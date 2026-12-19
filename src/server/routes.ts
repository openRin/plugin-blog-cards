import { Router } from "@openrin/contracts/router";
import type { ServerEnv } from "@openrin/server";
import { localizedErrorPayload } from "@openrin/server/errors";
import {
  resolveBadgeCardSvg,
  resolveLatestCardSvg,
  resolvePostCardSvg,
  resolveProfileCardSvg,
  toSvgResponse,
} from "../lib/handler.ts";
import { loadBlogCardMeta } from "../lib/queries.ts";
import { normalizeLocale, SVG_CACHE_CONTROL } from "../lib/types.ts";
import { registerBlogCardsServerErrors } from "./errors.ts";

function decodeParam(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

export function createBlogCardsPublicRoutes() {
  registerBlogCardsServerErrors();
  const app = new Router<ServerEnv>();

  app.get("/meta", async (c) => {
    const db = c.get("rawDb");
    const langParam = c.req.query("lang");
    const preferred = langParam ? normalizeLocale(langParam) : undefined;
    const meta = await loadBlogCardMeta(db, preferred);
    c.header("Cache-Control", SVG_CACHE_CONTROL);
    return c.json(meta);
  });

  app.get("/profile.svg", async (c) => {
    const db = c.get("rawDb");
    const url = new URL(c.req.url);
    const payload = await resolveProfileCardSvg(db, url);
    return toSvgResponse(payload);
  });

  app.get("/latest.svg", async (c) => {
    const db = c.get("rawDb");
    const url = new URL(c.req.url);
    const payload = await resolveLatestCardSvg(db, url);
    return toSvgResponse(payload);
  });

  app.get("/post/:file", async (c) => {
    const rawFile = c.req.param("file") ?? "";
    if (!rawFile.endsWith(".svg")) {
      return c.json(await localizedErrorPayload(c, "NOT_FOUND", "blogCards.notFound"), 404);
    }
    const decoded = decodeParam(rawFile.slice(0, -4));
    const db = c.get("rawDb");
    const url = new URL(c.req.url);
    const payload = await resolvePostCardSvg(db, decoded ?? "", url);
    return toSvgResponse(payload);
  });

  app.get("/badge/:file", async (c) => {
    const rawFile = c.req.param("file") ?? "";
    if (!rawFile.endsWith(".svg")) {
      return c.json(await localizedErrorPayload(c, "NOT_FOUND", "blogCards.notFound"), 404);
    }
    const decoded = decodeParam(rawFile.slice(0, -4));
    if (!decoded) {
      return c.json(await localizedErrorPayload(c, "NOT_FOUND", "blogCards.notFound"), 404);
    }
    const db = c.get("rawDb");
    const url = new URL(c.req.url);
    const payload = await resolveBadgeCardSvg(db, decoded, url);
    if (!payload) {
      return c.json(await localizedErrorPayload(c, "NOT_FOUND", "blogCards.notFound"), 404);
    }
    return toSvgResponse(payload);
  });

  return app;
}

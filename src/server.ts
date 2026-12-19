import { defineServerPlugin, type McpService } from "@openrin/plugin-kernel/server";
import { registerBlogCardsServerErrors } from "./server/errors.ts";
import { registerBlogCardsMcpTools } from "./server/mcp.ts";

registerBlogCardsServerErrors();

export const blogCardsServerPlugin = defineServerPlugin({
  id: "blog-cards",
  name: "Edge Blog Cards & Badges",
  description:
    "Zero-table edge SVG profile cards, latest post lists, post previews, and Shields-style badges (/cards/*) for GitHub READMEs and embeds",
  version: "1.0.0",
  defaultEnabled: true,
  inject: { required: ["router"], optional: ["mcp"] },
  apply(ctx) {
    registerBlogCardsServerErrors();
    const router = ctx.require("router");
    ctx.onDispose(
      router.lazy("/v1/blog-cards", () =>
        import("./server/routes.ts").then((m) => m.createBlogCardsPublicRoutes()),
      ),
    );

    const mcpService: McpService | undefined =
      typeof ctx.service === "function" ? ctx.service("mcp") : undefined;

    if (mcpService) {
      for (const dispose of registerBlogCardsMcpTools(mcpService)) {
        ctx.onDispose(dispose);
      }
    } else if (typeof ctx.inject === "function") {
      ctx.inject(["mcp"], (mcpCtx) => {
        const mcp = mcpCtx.require("mcp");
        for (const dispose of registerBlogCardsMcpTools(mcp)) {
          mcpCtx.onDispose(dispose);
        }
      });
    }
  },
});

export default blogCardsServerPlugin;

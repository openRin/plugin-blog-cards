import { defineAdminPlugin } from "@openrin/plugin-kernel/admin";
import { IdCard } from "lucide-vue-next";
import { loadBlogCardsAdminLocale } from "./i18n/admin-async.ts";
import { BLOG_CARDS_NAV_LABELS } from "./i18n/index.ts";

export const blogCardsAdminPlugin = defineAdminPlugin({
  id: "blog-cards",
  inject: ["admin"],
  apply(ctx) {
    const admin = ctx.require("admin");

    for (const [locale, label] of Object.entries(BLOG_CARDS_NAV_LABELS)) {
      ctx.onDispose(
        admin.addMessages(locale, {
          blogCards: { nav: label },
        }),
      );
    }

    ctx.onDispose(admin.addLocaleLoader(loadBlogCardsAdminLocale));

    ctx.onDispose(
      admin.addRoute({
        path: "/blog-cards",
        name: "blog-cards",
        component: () => import("./admin/BlogCardsPage.vue"),
        meta: {
          titleKey: "blogCards.nav",
          permission: "site:manage",
          skeleton: "detail",
        },
      }),
    );

    ctx.onDispose(
      admin.addNavItem({
        id: "blog-cards",
        labelKey: "blogCards.nav",
        to: "/blog-cards",
        icon: IdCard,
        section: "content",
        order: 36,
        permission: "site:manage",
        featureId: "blog-cards",
      }),
    );
  },
});

export default blogCardsAdminPlugin;

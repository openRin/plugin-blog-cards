import type { TranslationSections } from "@openrin/i18n/async";
import type {} from "./index.ts";

export async function loadBlogCardsAdminLocale(locale: string): Promise<TranslationSections> {
  switch (locale) {
    case "zh-TW":
      return (await import("./dictionaries/zh-TW.ts")).blogCardsAdmin;
    case "en":
      return (await import("./dictionaries/en.ts")).blogCardsAdmin;
    case "ja":
      return (await import("./dictionaries/ja.ts")).blogCardsAdmin;
    default:
      return (await import("./dictionaries/zh-CN.ts")).blogCardsAdmin;
  }
}

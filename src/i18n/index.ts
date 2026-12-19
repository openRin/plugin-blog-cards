import {
  type AssertExactDictionary,
  type FlattenDictionaryKeys,
  registerTranslations,
} from "@openrin/i18n";
import { blogCardsAdmin as enAdmin } from "./dictionaries/en.ts";
import { blogCardsAdmin as jaAdmin } from "./dictionaries/ja.ts";
import { blogCardsAdmin as zhCNAdmin } from "./dictionaries/zh-CN.ts";
import { blogCardsAdmin as zhTWAdmin } from "./dictionaries/zh-TW.ts";

type _ExactZhCNAdmin = AssertExactDictionary<typeof enAdmin, typeof zhCNAdmin>;
type _ExactZhTWAdmin = AssertExactDictionary<typeof enAdmin, typeof zhTWAdmin>;
type _ExactJaAdmin = AssertExactDictionary<typeof enAdmin, typeof jaAdmin>;
void (null as unknown as _ExactZhCNAdmin | _ExactZhTWAdmin | _ExactJaAdmin);

export type BlogCardsTranslationKey = FlattenDictionaryKeys<typeof enAdmin>;

type BlogCardsKeyMap = {
  readonly [K in BlogCardsTranslationKey]: true;
};

declare module "@openrin/i18n" {
  interface I18nKeyRegistry extends BlogCardsKeyMap {}
}

export const BLOG_CARDS_NAV_LABELS: Record<string, string> = {
  en: enAdmin.blogCards.nav,
  "zh-CN": zhCNAdmin.blogCards.nav,
  "zh-TW": zhTWAdmin.blogCards.nav,
  ja: jaAdmin.blogCards.nav,
};

let registered = false;

export function registerBlogCardsI18n(): void {
  if (registered) return;
  registered = true;
  registerTranslations("en", enAdmin);
  registerTranslations("zh-CN", zhCNAdmin);
  registerTranslations("zh-TW", zhTWAdmin);
  registerTranslations("ja", jaAdmin);
}

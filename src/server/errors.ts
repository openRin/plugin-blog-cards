import type { SupportedLocale } from "@openrin/contracts/lite";
import type { AssertExactFlatKeys } from "@openrin/i18n";
import { registerServerErrors } from "@openrin/i18n/errors";

const BLOG_CARDS_ERRORS_EN = {
  "blogCards.notFound": "Card endpoint or badge metric not found",
  "blogCards.invalidSlug": "Invalid post slug",
} as const;

export type BlogCardsServerErrorKey = keyof typeof BLOG_CARDS_ERRORS_EN;

const BLOG_CARDS_ERRORS_ZH_CN = {
  "blogCards.notFound": "未找到对应的名片端点或徽章指标",
  "blogCards.invalidSlug": "文章别名无效",
} as const;

const BLOG_CARDS_ERRORS_ZH_TW = {
  "blogCards.notFound": "找不到對應的名片端點或徽章指標",
  "blogCards.invalidSlug": "文章別名無效",
} as const;

const BLOG_CARDS_ERRORS_JA = {
  "blogCards.notFound": "該当するカードエンドポイントまたはバッジ指標が見つかりません",
  "blogCards.invalidSlug": "記事スラッグが無効です",
} as const;

type _AssertZhCnErrors = AssertExactFlatKeys<
  typeof BLOG_CARDS_ERRORS_EN,
  typeof BLOG_CARDS_ERRORS_ZH_CN
>;
type _AssertZhTwErrors = AssertExactFlatKeys<
  typeof BLOG_CARDS_ERRORS_EN,
  typeof BLOG_CARDS_ERRORS_ZH_TW
>;
type _AssertJaErrors = AssertExactFlatKeys<
  typeof BLOG_CARDS_ERRORS_EN,
  typeof BLOG_CARDS_ERRORS_JA
>;

export type _BlogCardsServerErrorParityChecked = [
  _AssertZhCnErrors,
  _AssertZhTwErrors,
  _AssertJaErrors,
];

declare module "@openrin/i18n" {
  interface ServerErrorKeyRegistry extends Record<BlogCardsServerErrorKey, true> {}
}

export const BLOG_CARDS_SERVER_ERRORS: Record<
  SupportedLocale,
  Record<BlogCardsServerErrorKey, string>
> = {
  en: BLOG_CARDS_ERRORS_EN,
  "zh-CN": BLOG_CARDS_ERRORS_ZH_CN,
  "zh-TW": BLOG_CARDS_ERRORS_ZH_TW,
  ja: BLOG_CARDS_ERRORS_JA,
};

let registered = false;

export function registerBlogCardsServerErrors(): void {
  if (registered) return;
  registered = true;
  registerServerErrors("en", BLOG_CARDS_ERRORS_EN);
  registerServerErrors("zh-CN", BLOG_CARDS_ERRORS_ZH_CN);
  registerServerErrors("zh-TW", BLOG_CARDS_ERRORS_ZH_TW);
  registerServerErrors("ja", BLOG_CARDS_ERRORS_JA);
}

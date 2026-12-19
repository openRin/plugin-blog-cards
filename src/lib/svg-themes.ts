import type { BadgeMetric, CardLocale, CardThemeName } from "./types.ts";

export interface CardThemePalette {
  readonly bg: string;
  readonly bgSubtle: string;
  readonly border: string;
  readonly divider: string;
  readonly title: string;
  readonly text: string;
  readonly muted: string;
  readonly accent: string;
  readonly accentSoft: string;
  readonly accentText: string;
  readonly badgeLabelBg: string;
  readonly badgeLabelText: string;
  readonly badgeValueBg: string;
  readonly badgeValueText: string;
}

export const CARD_THEME_PALETTES: Record<CardThemeName, CardThemePalette> = {
  light: {
    bg: "#ffffff",
    bgSubtle: "#f8fafc",
    border: "#e2e8f0",
    divider: "#eef2f6",
    title: "#0f172a",
    text: "#334155",
    muted: "#64748b",
    accent: "#2563eb",
    accentSoft: "#eff6ff",
    accentText: "#1d4ed8",
    badgeLabelBg: "#334155",
    badgeLabelText: "#f8fafc",
    badgeValueBg: "#2563eb",
    badgeValueText: "#ffffff",
  },
  dark: {
    bg: "#0f172a",
    bgSubtle: "#162033",
    border: "#26334a",
    divider: "#1e293b",
    title: "#f8fafc",
    text: "#cbd5e1",
    muted: "#94a3b8",
    accent: "#60a5fa",
    accentSoft: "#172554",
    accentText: "#93c5fd",
    badgeLabelBg: "#1e293b",
    badgeLabelText: "#e2e8f0",
    badgeValueBg: "#3b82f6",
    badgeValueText: "#ffffff",
  },
  rose: {
    bg: "#fffbfc",
    bgSubtle: "#fff1f2",
    border: "#fecdd3",
    divider: "#ffe4e6",
    title: "#4c0519",
    text: "#881337",
    muted: "#9f4d62",
    accent: "#e11d48",
    accentSoft: "#ffe4e6",
    accentText: "#be123c",
    badgeLabelBg: "#4c0519",
    badgeLabelText: "#fff1f2",
    badgeValueBg: "#e11d48",
    badgeValueText: "#ffffff",
  },
  slate: {
    bg: "#18181b",
    bgSubtle: "#222227",
    border: "#32323a",
    divider: "#27272e",
    title: "#fafafa",
    text: "#d4d4d8",
    muted: "#a1a1aa",
    accent: "#38bdf8",
    accentSoft: "#0c2d3f",
    accentText: "#7dd3fc",
    badgeLabelBg: "#27272a",
    badgeLabelText: "#e4e4e7",
    badgeValueBg: "#0284c7",
    badgeValueText: "#ffffff",
  },
};

export interface CardSvgLabels {
  readonly posts: string;
  readonly views: string;
  readonly comments: string;
  readonly friends: string;
  readonly latestPost: string;
  readonly latestPostsTitle: string;
  readonly noPosts: string;
  readonly minRead: (minutes: number) => string;
  readonly protectedPost: string;
  readonly notFoundTitle: string;
  readonly notFoundHint: string;
}

export const CARD_SVG_LABELS: Record<CardLocale, CardSvgLabels> = {
  en: {
    posts: "Posts",
    views: "Views",
    comments: "Comments",
    friends: "Friends",
    latestPost: "Latest",
    latestPostsTitle: "Latest Posts",
    noPosts: "No published posts yet",
    minRead: (m) => `${m} min read`,
    protectedPost: "Password-protected post",
    notFoundTitle: "Post not found",
    notFoundHint: "This post may be unpublished or removed.",
  },
  "zh-CN": {
    posts: "文章",
    views: "阅读",
    comments: "评论",
    friends: "友链",
    latestPost: "最新",
    latestPostsTitle: "最新文章",
    noPosts: "暂无已发布文章",
    minRead: (m) => `约 ${m} 分钟阅读`,
    protectedPost: "此文章受密码保护",
    notFoundTitle: "未找到文章",
    notFoundHint: "该文章可能尚未发布或已被移除。",
  },
  "zh-TW": {
    posts: "文章",
    views: "閱讀",
    comments: "評論",
    friends: "友鏈",
    latestPost: "最新",
    latestPostsTitle: "最新文章",
    noPosts: "暫無已發佈文章",
    minRead: (m) => `約 ${m} 分鐘閱讀`,
    protectedPost: "此文章受密碼保護",
    notFoundTitle: "找不到文章",
    notFoundHint: "此文章可能尚未發佈或已被移除。",
  },
  ja: {
    posts: "記事",
    views: "閲覧",
    comments: "コメント",
    friends: "リンク",
    latestPost: "最新",
    latestPostsTitle: "最新の記事",
    noPosts: "公開済みの記事はまだありません",
    minRead: (m) => `読了目安 ${m} 分`,
    protectedPost: "パスワード保護された記事",
    notFoundTitle: "記事が見つかりません",
    notFoundHint: "この記事は未公開または削除された可能性があります。",
  },
};

export function getBadgeLabel(metric: BadgeMetric, locale: CardLocale): string {
  return CARD_SVG_LABELS[locale][metric];
}

export const SVG_FONT_STACK =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'Hiragino Kaku Gothic ProN', sans-serif";

import {
  cleanSingleLine,
  escapeXml,
  estimateTextPx,
  formatCompactNumber,
  formatShortDate,
  truncateText,
  wrapTextLines,
} from "./escape.ts";
import {
  CARD_SVG_LABELS,
  CARD_THEME_PALETTES,
  getBadgeLabel,
  SVG_FONT_STACK,
} from "./svg-themes.ts";
import type {
  BadgeMetric,
  CardLocale,
  CardThemeName,
  LatestPostItem,
  PostCardData,
  ProfileCardData,
} from "./types.ts";

const CARD_WIDTH = 496;
const CARD_RADIUS = 12;

function renderBaseStyle(fontFamily: string): string {
  return `<style>text{font-family:${fontFamily};}</style>`;
}

export function renderProfileCardSvg(
  data: ProfileCardData,
  themeName: CardThemeName,
  locale: CardLocale,
): string {
  const t = CARD_THEME_PALETTES[themeName];
  const l = CARD_SVG_LABELS[locale];
  const height = 166;

  const siteTitle = truncateText(data.siteName || "Rin", 30);
  const host = truncateText(data.host || "", 26);
  const desc = truncateText(data.description || "", 58);
  const latestTitle = data.latestPost
    ? truncateText(data.latestPost.title, 44)
    : l.noPosts;
  const postsVal = formatCompactNumber(data.stats.posts);
  const viewsVal = formatCompactNumber(data.stats.views);

  const metricPillX = 332;
  const metricColGap = 76;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${height}" viewBox="0 0 ${CARD_WIDTH} ${height}" role="img" aria-label="${escapeXml(siteTitle)}">
  ${renderBaseStyle(SVG_FONT_STACK)}
  <rect x="0.5" y="0.5" width="${CARD_WIDTH - 1}" height="${height - 1}" rx="${CARD_RADIUS}" fill="${t.bg}" stroke="${t.border}" stroke-width="1"/>
  <circle cx="30" cy="34" r="5" fill="${t.accent}"/>
  <text x="44" y="39" font-size="18" font-weight="700" fill="${t.title}">${escapeXml(siteTitle)}</text>
  ${host ? `<text x="${CARD_WIDTH - 24}" y="38" font-size="11.5" font-weight="500" fill="${t.muted}" text-anchor="end">${escapeXml(host)}</text>` : ""}
  <text x="24" y="64" font-size="13" fill="${t.text}">${escapeXml(desc)}</text>
  <line x1="24" y1="84" x2="${CARD_WIDTH - 24}" y2="84" stroke="${t.divider}" stroke-width="1"/>
  <rect x="24" y="96" width="292" height="48" rx="8" fill="${t.bgSubtle}" stroke="${t.divider}" stroke-width="1"/>
  <text x="36" y="114" font-size="10.5" font-weight="600" letter-spacing="0.04em" fill="${t.accentText}">${escapeXml(l.latestPost.toUpperCase())}</text>
  <text x="36" y="133" font-size="12.5" font-weight="600" fill="${t.title}">${escapeXml(latestTitle)}</text>
  <text x="${metricPillX + 34}" y="116" font-size="19" font-weight="700" fill="${t.title}" text-anchor="middle">${escapeXml(postsVal)}</text>
  <text x="${metricPillX + 34}" y="135" font-size="11" fill="${t.muted}" text-anchor="middle">${escapeXml(l.posts)}</text>
  <line x1="${metricPillX + metricColGap - 4}" y1="100" x2="${metricPillX + metricColGap - 4}" y2="140" stroke="${t.divider}" stroke-width="1"/>
  <text x="${metricPillX + metricColGap + 34}" y="116" font-size="19" font-weight="700" fill="${t.title}" text-anchor="middle">${escapeXml(viewsVal)}</text>
  <text x="${metricPillX + metricColGap + 34}" y="135" font-size="11" fill="${t.muted}" text-anchor="middle">${escapeXml(l.views)}</text>
</svg>`;
}

export function renderLatestCardSvg(
  siteName: string,
  posts: readonly LatestPostItem[],
  themeName: CardThemeName,
  locale: CardLocale,
): string {
  const t = CARD_THEME_PALETTES[themeName];
  const l = CARD_SVG_LABELS[locale];

  const headerHeight = 52;
  const rowHeight = 36;
  const emptyHeight = 56;
  const bottomPad = 14;
  const bodyHeight = posts.length > 0 ? posts.length * rowHeight : emptyHeight;
  const height = headerHeight + bodyHeight + bottomPad;

  const heading = truncateText(siteName || "Rin", 28);
  const sub = truncateText(l.latestPostsTitle, 20);

  const rowsMarkup =
    posts.length > 0
      ? posts
          .map((post, idx) => {
            const y = headerHeight + idx * rowHeight;
            const dateStr = formatShortDate(post.publishedAt);
            const titleStr = truncateText(post.title, dateStr ? 46 : 58);
            const parts = [
              `<circle cx="30" cy="${y + 18}" r="3" fill="${t.accent}"/>`,
              `<text x="42" y="${y + 22}" font-size="13" font-weight="500" fill="${t.title}">${escapeXml(titleStr)}</text>`,
            ];
            if (dateStr) {
              parts.push(
                `<text x="${CARD_WIDTH - 24}" y="${y + 22}" font-size="11.5" fill="${t.muted}" text-anchor="end">${escapeXml(dateStr)}</text>`,
              );
            }
            if (idx < posts.length - 1) {
              parts.push(
                `<line x1="24" y1="${y + rowHeight}" x2="${CARD_WIDTH - 24}" y2="${y + rowHeight}" stroke="${t.divider}" stroke-width="1"/>`,
              );
            }
            return parts.join("\n  ");
          })
          .join("\n  ")
      : `<text x="24" y="${headerHeight + 34}" font-size="13" fill="${t.muted}">${escapeXml(l.noPosts)}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${height}" viewBox="0 0 ${CARD_WIDTH} ${height}" role="img" aria-label="${escapeXml(`${heading} - ${sub}`)}">
  ${renderBaseStyle(SVG_FONT_STACK)}
  <rect x="0.5" y="0.5" width="${CARD_WIDTH - 1}" height="${height - 1}" rx="${CARD_RADIUS}" fill="${t.bg}" stroke="${t.border}" stroke-width="1"/>
  <circle cx="30" cy="27" r="4.5" fill="${t.accent}"/>
  <text x="43" y="32" font-size="14.5" font-weight="700" fill="${t.title}">${escapeXml(heading)}</text>
  <rect x="${CARD_WIDTH - 24 - Math.max(66, estimateTextPx(sub, 11) + 18)}" y="16" width="${Math.max(66, estimateTextPx(sub, 11) + 18)}" height="22" rx="11" fill="${t.accentSoft}"/>
  <text x="${CARD_WIDTH - 24 - Math.max(66, estimateTextPx(sub, 11) + 18) / 2}" y="31" font-size="11" font-weight="600" fill="${t.accentText}" text-anchor="middle">${escapeXml(sub)}</text>
  <line x1="24" y1="${headerHeight}" x2="${CARD_WIDTH - 24}" y2="${headerHeight}" stroke="${t.divider}" stroke-width="1"/>
  ${rowsMarkup}
</svg>`;
}

export function renderPostCardSvg(
  siteName: string,
  post: PostCardData,
  themeName: CardThemeName,
  locale: CardLocale,
): string {
  const t = CARD_THEME_PALETTES[themeName];
  const l = CARD_SVG_LABELS[locale];

  const titleLines = wrapTextLines(post.title, 44, 2);
  const summarySource = post.isProtected ? l.protectedPost : post.summary;
  const summaryLines = summarySource ? wrapTextLines(summarySource, 62, 2) : [];

  const titleYStart = 58;
  const titleLineStep = 23;
  const summaryYStart = titleYStart + titleLines.length * titleLineStep + 8;
  const summaryLineStep = 19;
  const tagsRowY =
    summaryLines.length > 0
      ? summaryYStart + summaryLines.length * summaryLineStep + 10
      : titleYStart + titleLines.length * titleLineStep + 16;

  const hasTags = post.tags.length > 0;
  const height = hasTags ? tagsRowY + 38 : tagsRowY + 12;

  const siteLabel = truncateText(siteName || "Rin", 28);
  const dateStr = formatShortDate(post.publishedAt);
  const metaParts: string[] = [];
  if (dateStr) metaParts.push(dateStr);
  metaParts.push(l.minRead(post.readingMinutes));
  if (post.views > 0) metaParts.push(`${formatCompactNumber(post.views)} ${l.views}`);
  const metaText = metaParts.join(" · ");

  const titleMarkup = titleLines
    .map(
      (line, idx) =>
        `<text x="24" y="${titleYStart + idx * titleLineStep}" font-size="17" font-weight="700" fill="${t.title}">${escapeXml(line)}</text>`,
    )
    .join("\n  ");

  const summaryMarkup = summaryLines
    .map(
      (line, idx) =>
        `<text x="24" y="${summaryYStart + idx * summaryLineStep}" font-size="12.5" fill="${t.text}">${escapeXml(line)}</text>`,
    )
    .join("\n  ");

  let cursorX = 24;
  const tagChips: string[] = [];
  for (const rawTag of post.tags.slice(0, 4)) {
    const label = `#${truncateText(rawTag, 16)}`;
    const chipWidth = Math.max(40, estimateTextPx(label, 11) + 18);
    if (cursorX + chipWidth > CARD_WIDTH - 24) break;
    tagChips.push(
      `<rect x="${cursorX}" y="${tagsRowY}" width="${chipWidth}" height="22" rx="11" fill="${t.accentSoft}"/>` +
        `<text x="${cursorX + chipWidth / 2}" y="${tagsRowY + 15}" font-size="11" font-weight="600" fill="${t.accentText}" text-anchor="middle">${escapeXml(label)}</text>`,
    );
    cursorX += chipWidth + 8;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${height}" viewBox="0 0 ${CARD_WIDTH} ${height}" role="img" aria-label="${escapeXml(post.title)}">
  ${renderBaseStyle(SVG_FONT_STACK)}
  <rect x="0.5" y="0.5" width="${CARD_WIDTH - 1}" height="${height - 1}" rx="${CARD_RADIUS}" fill="${t.bg}" stroke="${t.border}" stroke-width="1"/>
  <circle cx="29" cy="28" r="4" fill="${t.accent}"/>
  <text x="40" y="32" font-size="12" font-weight="600" fill="${t.muted}">${escapeXml(siteLabel)}</text>
  <text x="${CARD_WIDTH - 24}" y="32" font-size="11.5" fill="${t.muted}" text-anchor="end">${escapeXml(metaText)}</text>
  ${titleMarkup}
  ${summaryMarkup}
  ${tagChips.join("\n  ")}
</svg>`;
}

export function renderNotFoundCardSvg(
  slug: string,
  themeName: CardThemeName,
  locale: CardLocale,
): string {
  const t = CARD_THEME_PALETTES[themeName];
  const l = CARD_SVG_LABELS[locale];
  const height = 112;
  const safeSlug = truncateText(slug || "unknown", 36);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${height}" viewBox="0 0 ${CARD_WIDTH} ${height}" role="img" aria-label="${escapeXml(l.notFoundTitle)}">
  ${renderBaseStyle(SVG_FONT_STACK)}
  <rect x="0.5" y="0.5" width="${CARD_WIDTH - 1}" height="${height - 1}" rx="${CARD_RADIUS}" fill="${t.bg}" stroke="${t.border}" stroke-width="1"/>
  <rect x="24" y="24" width="44" height="22" rx="6" fill="${t.bgSubtle}" stroke="${t.border}" stroke-width="1"/>
  <text x="46" y="39" font-size="11.5" font-weight="700" fill="${t.muted}" text-anchor="middle">404</text>
  <text x="78" y="40" font-size="15.5" font-weight="700" fill="${t.title}">${escapeXml(l.notFoundTitle)}</text>
  <text x="24" y="68" font-size="12.5" fill="${t.text}">${escapeXml(l.notFoundHint)}</text>
  <text x="24" y="90" font-size="11.5" fill="${t.muted}">/post/${escapeXml(safeSlug)}</text>
</svg>`;
}

export function renderBadgeSvg(
  metric: BadgeMetric,
  count: number,
  themeName: CardThemeName,
  locale: CardLocale,
): string {
  const t = CARD_THEME_PALETTES[themeName];
  const label = cleanSingleLine(getBadgeLabel(metric, locale));
  const value = formatCompactNumber(count);

  const height = 22;
  const radius = 4;
  const labelWidth = Math.max(46, estimateTextPx(label, 11.5) + 18);
  const valueWidth = Math.max(32, estimateTextPx(value, 11.5) + 16);
  const totalWidth = labelWidth + valueWidth;
  const ariaLabel = `${label}: ${value}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="${height}" viewBox="0 0 ${totalWidth} ${height}" role="img" aria-label="${escapeXml(ariaLabel)}">
  ${renderBaseStyle(SVG_FONT_STACK)}
  <title>${escapeXml(ariaLabel)}</title>
  <clipPath id="r"><rect width="${totalWidth}" height="${height}" rx="${radius}" fill="#fff"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="${labelWidth}" height="${height}" fill="${t.badgeLabelBg}"/>
    <rect x="${labelWidth}" width="${valueWidth}" height="${height}" fill="${t.badgeValueBg}"/>
  </g>
  <text x="${(labelWidth / 2).toFixed(1)}" y="15" font-size="11.5" font-weight="600" fill="${t.badgeLabelText}" text-anchor="middle">${escapeXml(label)}</text>
  <text x="${(labelWidth + valueWidth / 2).toFixed(1)}" y="15" font-size="11.5" font-weight="700" fill="${t.badgeValueText}" text-anchor="middle">${escapeXml(value)}</text>
</svg>`;
}

// biome-ignore lint/suspicious/noControlCharactersInRegex: strip XML-invalid control characters
const XML_CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Strip XML-invalid control characters and escape all XML special entities.
 * Guarantees zero XSS when interpolating arbitrary strings into SVG markup.
 */
export function escapeXml(raw: unknown): string {
  const str = String(raw ?? "").replace(XML_CONTROL_CHARS, "");
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Collapse whitespace into single spaces and remove control characters. */
export function cleanSingleLine(raw: unknown): string {
  return String(raw ?? "")
    .replace(XML_CONTROL_CHARS, "")
    .replace(/\s+/g, " ")
    .trim();
}

function isWideCodePoint(codePoint: number): boolean {
  return (
    (codePoint >= 0x1100 && codePoint <= 0x115f) ||
    (codePoint >= 0x2e80 && codePoint <= 0xa4cf) ||
    (codePoint >= 0xac00 && codePoint <= 0xd7a3) ||
    (codePoint >= 0xf900 && codePoint <= 0xfaff) ||
    (codePoint >= 0xfe10 && codePoint <= 0xfe6f) ||
    (codePoint >= 0xff00 && codePoint <= 0xff60) ||
    (codePoint >= 0xffe0 && codePoint <= 0xffe6) ||
    (codePoint >= 0x20000 && codePoint <= 0x2fffd) ||
    (codePoint >= 0x30000 && codePoint <= 0x3fffd)
  );
}

/**
 * Estimate visual width in half-width Latin character units.
 * CJK and full-width symbols count as ~1.85 units.
 */
export function measureTextUnits(text: string): number {
  let units = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    if (isWideCodePoint(cp)) {
      units += 1.85;
    } else if (cp >= 0x41 && cp <= 0x5a) {
      units += 1.15;
    } else if (
      ch === "i" ||
      ch === "l" ||
      ch === "I" ||
      ch === "." ||
      ch === "," ||
      ch === ":" ||
      ch === " "
    ) {
      units += 0.55;
    } else if (ch === "m" || ch === "w" || ch === "M" || ch === "W") {
      units += 1.35;
    } else {
      units += 0.92;
    }
  }
  return units;
}

/** Estimate rendered pixel width in a typical sans-serif font. */
export function estimateTextPx(text: string, fontSizePx: number): number {
  return Math.ceil(measureTextUnits(text) * fontSizePx * 0.56);
}

/** Truncate text safely on Unicode code points to fit within maxUnits. */
export function truncateText(raw: string, maxUnits: number): string {
  const cleaned = cleanSingleLine(raw);
  if (!cleaned) return "";
  if (measureTextUnits(cleaned) <= maxUnits) return cleaned;

  const limit = Math.max(2, maxUnits - 1.4);
  let units = 0;
  let result = "";
  for (const ch of cleaned) {
    const next = units + measureTextUnits(ch);
    if (next > limit) break;
    result += ch;
    units = next;
  }
  return `${result.trimEnd()}…`;
}

/** Split text into at most maxLines lines fitting maxUnits each. */
export function wrapTextLines(raw: string, maxUnits: number, maxLines: number): string[] {
  const cleaned = cleanSingleLine(raw);
  if (!cleaned || maxLines <= 0) return [];
  if (measureTextUnits(cleaned) <= maxUnits) return [cleaned];

  const lines: string[] = [];
  let current = "";
  let currentUnits = 0;

  for (const ch of cleaned) {
    const charUnits = measureTextUnits(ch);
    if (currentUnits + charUnits > maxUnits && current.length > 0) {
      if (lines.length === maxLines - 1) {
        const rest = `${current}${ch}`.trimEnd();
        lines.push(truncateText(rest, maxUnits));
        return lines;
      }
      // Prefer breaking on a space when near the end of a Latin word.
      const lastSpace = current.lastIndexOf(" ");
      if (lastSpace > current.length * 0.55 && !isWideCodePoint(ch.codePointAt(0) ?? 0)) {
        lines.push(current.slice(0, lastSpace).trimEnd());
        current = current.slice(lastSpace + 1) + ch;
        currentUnits = measureTextUnits(current);
      } else {
        lines.push(current.trimEnd());
        current = ch === " " ? "" : ch;
        currentUnits = current ? charUnits : 0;
      }
    } else {
      current += ch;
      currentUnits += charUnits;
    }
  }

  if (current.trim().length > 0) {
    lines.push(truncateText(current, maxUnits));
  }

  return lines.slice(0, maxLines);
}

/** Format large counters compactly (e.g. 1250 -> 1.3k). */
export function formatCompactNumber(value: number): string {
  const safe = Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  if (safe >= 1_000_000) {
    return `${(safe / 1_000_000).toFixed(safe >= 10_000_000 ? 0 : 1).replace(/\.0$/, "")}M`;
  }
  if (safe >= 10_000) {
    return `${(safe / 1_000).toFixed(0)}k`;
  }
  if (safe >= 1_000) {
    return `${(safe / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  }
  return String(safe);
}

/** Format an ISO timestamp as YYYY-MM-DD. */
export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const match = String(iso).match(/^(\d{4}-\d{2}-\d{2})/);
  if (match?.[1]) return match[1];
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

/** Estimate reading time in minutes for mixed CJK + Latin text. */
export function estimateReadingMinutes(plainText: string | null | undefined): number {
  if (!plainText) return 1;
  const cleaned = cleanSingleLine(plainText);
  if (!cleaned) return 1;

  let cjkChars = 0;
  const withoutCjk = cleaned.replace(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g, () => {
    cjkChars += 1;
    return " ";
  });
  const latinWords = withoutCjk.split(/\s+/).filter(Boolean).length;
  const minutes = Math.ceil(cjkChars / 400 + latinWords / 200);
  return Math.max(1, minutes);
}

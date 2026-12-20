import { apiRequest, useAdminI18n } from "@openrin/admin-runtime";
import { copyToClipboard, toast } from "@openrin/ui";
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import {
  type BadgeMetric,
  type BlogCardMetaResponse,
  buildCardSnippet,
  buildCardUrl,
  type CardKind,
  type CardLocale,
  type CardThemeName,
} from "../lib/types.ts";

export type StudioLocaleOption = "auto" | CardLocale;
export type StudioPathMode = "cards" | "api";
export type StudioSnippetKind = "markdown" | "html" | "url";

function getBrowserOrigin(): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "https://example.com";
}

export function useBlogCardsStudio() {
  const { t } = useAdminI18n();

  const origin = getBrowserOrigin();
  const cardKind = ref<CardKind>("profile");
  const theme = ref<CardThemeName>("light");
  const cardLocale = ref<StudioLocaleOption>("auto");
  const latestLimit = ref<string>("3");
  const postSlug = ref<string>("");
  const badgeMetric = ref<BadgeMetric>("posts");
  const pathMode = ref<StudioPathMode>("cards");
  const previewNonce = ref<number>(0);
  const previewError = ref<boolean>(false);
  const previewLoading = ref<boolean>(true);
  const meta = ref<BlogCardMetaResponse | null>(null);
  const copiedKind = ref<StudioSnippetKind | null>(null);
  let copyTimer: ReturnType<typeof setTimeout> | null = null;

  const resolvedLang = computed<CardLocale | undefined>(() =>
    cardLocale.value === "auto" ? undefined : cardLocale.value,
  );

  const parsedLimit = computed<number>(() => {
    const n = Number(latestLimit.value);
    if (!Number.isFinite(n)) return 3;
    return Math.min(5, Math.max(1, Math.floor(n)));
  });

  const effectiveSlug = computed<string>(
    () => postSlug.value.trim() || meta.value?.recentPosts[0]?.slug || "hello-world",
  );

  const snippets = computed(() => {
    const siteName = meta.value?.siteName || "Blog";
    const alt =
      cardKind.value === "profile"
        ? `${siteName} Profile Card`
        : cardKind.value === "latest"
          ? `${siteName} Latest Posts`
          : cardKind.value === "post"
            ? `${siteName} - ${effectiveSlug.value}`
            : `${siteName} ${badgeMetric.value}`;

    return buildCardSnippet(cardKind.value, {
      origin,
      useApiFallback: pathMode.value === "api",
      theme: theme.value,
      lang: resolvedLang.value,
      limit: parsedLimit.value,
      slug: effectiveSlug.value,
      metric: badgeMetric.value,
      alt,
    });
  });

  // Always preview via the Worker-routed API endpoint so live preview works
  // even before a host redeploys with workerRoutes: ["/cards/"].
  const previewSrc = computed(() => {
    const base = buildCardUrl(cardKind.value, {
      origin: "",
      useApiFallback: true,
      theme: theme.value,
      lang: resolvedLang.value,
      limit: parsedLimit.value,
      slug: effectiveSlug.value,
      metric: badgeMetric.value,
    });
    if (previewNonce.value === 0) return base;
    return `${base}${base.includes("?") ? "&" : "?"}_r=${previewNonce.value}`;
  });

  watch(previewSrc, () => {
    previewError.value = false;
    previewLoading.value = true;
  });

  watch(snippets, () => {
    if (copiedKind.value !== null) {
      clearCopyTimer();
      copiedKind.value = null;
    }
  });

  const isDarkStage = computed(() => theme.value === "light" || theme.value === "rose");

  function clearCopyTimer(): void {
    if (copyTimer !== null) {
      clearTimeout(copyTimer);
      copyTimer = null;
    }
  }

  async function loadMeta(): Promise<void> {
    try {
      const data = await apiRequest<BlogCardMetaResponse>("/api/v1/blog-cards/meta", {
        method: "GET",
      });
      meta.value = data;
      if (!postSlug.value && data.recentPosts.length > 0) {
        postSlug.value = data.recentPosts[0]?.slug ?? "";
      }
    } catch {
      // Meta quick-picker is progressive enhancement only.
    }
  }

  function refreshPreview(): void {
    previewNonce.value += 1;
  }

  function onPreviewLoad(): void {
    previewLoading.value = false;
    previewError.value = false;
  }

  function onPreviewError(): void {
    previewLoading.value = false;
    previewError.value = true;
  }

  async function copySnippet(kind: StudioSnippetKind): Promise<void> {
    const text =
      kind === "markdown"
        ? snippets.value.markdown
        : kind === "html"
          ? snippets.value.html
          : snippets.value.url;
    const messageKey =
      kind === "markdown"
        ? "blogCards.copiedMarkdown"
        : kind === "html"
          ? "blogCards.copiedHtml"
          : "blogCards.copiedUrl";
    const ok = await copyToClipboard(text);
    if (ok) {
      copiedKind.value = kind;
      clearCopyTimer();
      copyTimer = setTimeout(() => {
        copiedKind.value = null;
        copyTimer = null;
      }, 1600);
      toast.success(t(messageKey));
    }
  }

  onMounted(() => {
    void loadMeta();
  });

  onBeforeUnmount(() => {
    clearCopyTimer();
  });

  return {
    t,
    cardKind,
    theme,
    cardLocale,
    latestLimit,
    postSlug,
    badgeMetric,
    pathMode,
    previewSrc,
    previewError,
    previewLoading,
    isDarkStage,
    meta,
    snippets,
    copiedKind,
    refreshPreview,
    onPreviewLoad,
    onPreviewError,
    copySnippet,
  };
}

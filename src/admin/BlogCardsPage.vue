<script setup lang="ts">
import {
  RinBadge,
  RinCard,
  RinColumn,
  RinInput,
  RinRow,
  RinSegmented,
  type RinSegmentedOption,
  RinSelect,
  type RinSelectOption,
} from "@openrin/ui";
import { computed } from "vue";
import type { BadgeMetric, CardKind, CardThemeName } from "../lib/types.ts";
import StudioPreviewPane from "./StudioPreviewPane.vue";
import {
  type StudioLocaleOption,
  type StudioPathMode,
  useBlogCardsStudio,
} from "./use-studio.ts";

const {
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
  refreshPreview,
  onPreviewLoad,
  onPreviewError,
  copySnippet,
} = useBlogCardsStudio();

const kindOptions = computed<RinSegmentedOption[]>(() => [
  { value: "profile", label: t("blogCards.cardTypeProfile") },
  { value: "latest", label: t("blogCards.cardTypeLatest") },
  { value: "post", label: t("blogCards.cardTypePost") },
  { value: "badge", label: t("blogCards.cardTypeBadge") },
]);

const themeOptions = computed<RinSegmentedOption[]>(() => [
  { value: "light", label: t("blogCards.themeLight") },
  { value: "dark", label: t("blogCards.themeDark") },
  { value: "rose", label: t("blogCards.themeRose") },
  { value: "slate", label: t("blogCards.themeSlate") },
]);

const localeOptions = computed<RinSelectOption[]>(() => [
  { value: "auto", label: t("blogCards.localeAuto") },
  { value: "en", label: t("blogCards.localeEn") },
  { value: "zh-CN", label: t("blogCards.localeZhCN") },
  { value: "zh-TW", label: t("blogCards.localeZhTW") },
  { value: "ja", label: t("blogCards.localeJa") },
]);

const limitOptions = computed<RinSelectOption[]>(() =>
  ["1", "2", "3", "4", "5"].map((value) => ({ value, label: value })),
);

const metricOptions = computed<RinSelectOption[]>(() => [
  { value: "posts", label: t("blogCards.metricPosts") },
  { value: "views", label: t("blogCards.metricViews") },
  { value: "comments", label: t("blogCards.metricComments") },
  { value: "friends", label: t("blogCards.metricFriends") },
]);

const pathModeOptions = computed<RinSegmentedOption[]>(() => [
  { value: "cards", label: t("blogCards.pathModeCards") },
  { value: "api", label: t("blogCards.pathModeApi") },
]);

const recentPostOptions = computed<RinSelectOption[]>(() =>
  (meta.value?.recentPosts ?? []).map((item) => ({
    value: item.slug,
    label: item.title,
  })),
);
</script>

<template>
  <RinColumn :gap="4" class="cards-studio-root">
    <RinRow :gap="3" align="center" justify="between" wrap>
      <p class="cards-studio-subtitle">{{ t("blogCards.studioSubtitle") }}</p>
      <RinBadge tone="muted">{{ t("blogCards.cacheBadge") }}</RinBadge>
    </RinRow>

    <RinCard variant="bordered" padding="none" class="cards-studio-card">
      <div class="cards-studio-grid">
        <div class="cards-controls-pane">
          <RinColumn :gap="4">
            <div class="cards-field">
              <label class="cards-field-label">{{ t("blogCards.cardTypeLabel") }}</label>
              <RinSegmented
                :model-value="cardKind"
                :options="kindOptions"
                size="sm"
                :aria-label="t('blogCards.cardTypeLabel')"
                @update:model-value="cardKind = $event as CardKind"
              />
            </div>

            <div class="cards-field">
              <label class="cards-field-label">{{ t("blogCards.themeLabel") }}</label>
              <RinSegmented
                :model-value="theme"
                :options="themeOptions"
                size="sm"
                :aria-label="t('blogCards.themeLabel')"
                @update:model-value="theme = $event as CardThemeName"
              />
            </div>

            <div class="cards-field">
              <label for="blog-cards-locale" class="cards-field-label">
                {{ t("blogCards.localeLabel") }}
              </label>
              <RinSelect
                id="blog-cards-locale"
                :model-value="cardLocale"
                size="sm"
                :options="localeOptions"
                @update:model-value="cardLocale = ($event || 'auto') as StudioLocaleOption"
              />
            </div>

            <div v-if="cardKind === 'latest'" class="cards-field">
              <label for="blog-cards-limit" class="cards-field-label">
                {{ t("blogCards.limitLabel") }}
              </label>
              <RinSelect
                id="blog-cards-limit"
                :model-value="latestLimit"
                size="sm"
                :options="limitOptions"
                @update:model-value="latestLimit = $event || '3'"
              />
            </div>

            <template v-if="cardKind === 'post'">
              <div v-if="recentPostOptions.length > 0" class="cards-field">
                <label for="blog-cards-recent" class="cards-field-label">
                  {{ t("blogCards.recentPostsLabel") }}
                </label>
                <RinSelect
                  id="blog-cards-recent"
                  :model-value="postSlug"
                  size="sm"
                  :options="recentPostOptions"
                  :placeholder="t('blogCards.recentPostsPlaceholder')"
                  @update:model-value="postSlug = $event || ''"
                />
              </div>

              <div class="cards-field">
                <label for="blog-cards-slug" class="cards-field-label">
                  {{ t("blogCards.slugLabel") }}
                </label>
                <RinInput
                  id="blog-cards-slug"
                  v-model="postSlug"
                  size="sm"
                  :placeholder="t('blogCards.slugPlaceholder')"
                />
              </div>
            </template>

            <div v-if="cardKind === 'badge'" class="cards-field">
              <label for="blog-cards-metric" class="cards-field-label">
                {{ t("blogCards.metricLabel") }}
              </label>
              <RinSelect
                id="blog-cards-metric"
                :model-value="badgeMetric"
                size="sm"
                :options="metricOptions"
                @update:model-value="badgeMetric = ($event || 'posts') as BadgeMetric"
              />
            </div>

            <div class="cards-field">
              <label class="cards-field-label">{{ t("blogCards.pathModeLabel") }}</label>
              <RinSegmented
                :model-value="pathMode"
                :options="pathModeOptions"
                size="sm"
                :aria-label="t('blogCards.pathModeLabel')"
                @update:model-value="pathMode = $event as StudioPathMode"
              />
            </div>

            <div v-if="meta" class="cards-stats-strip">
              <div class="cards-stat-item">
                <span class="cards-stat-value">{{ meta.stats.posts }}</span>
                <span class="cards-stat-label">{{ t("blogCards.metricPosts") }}</span>
              </div>
              <div class="cards-stat-item">
                <span class="cards-stat-value">{{ meta.stats.views }}</span>
                <span class="cards-stat-label">{{ t("blogCards.metricViews") }}</span>
              </div>
              <div class="cards-stat-item">
                <span class="cards-stat-value">{{ meta.stats.comments }}</span>
                <span class="cards-stat-label">{{ t("blogCards.metricComments") }}</span>
              </div>
              <div class="cards-stat-item">
                <span class="cards-stat-value">{{ meta.stats.friends }}</span>
                <span class="cards-stat-label">{{ t("blogCards.metricFriends") }}</span>
              </div>
            </div>
          </RinColumn>
        </div>

        <StudioPreviewPane
          :preview-src="previewSrc"
          :preview-error="previewError"
          :preview-loading="previewLoading"
          :is-dark-stage="isDarkStage"
          :snippets="snippets"
          @refresh="refreshPreview"
          @load="onPreviewLoad"
          @error="onPreviewError"
          @copy="copySnippet"
        />
      </div>
    </RinCard>
  </RinColumn>
</template>

<style scoped lang="less">
.cards-studio-root {
  width: 100%;
}

.cards-studio-subtitle {
  margin: 0;
  font-size: 0.875rem;
  color: var(--rin-text-muted);
}

.cards-studio-card {
  width: 100%;
  overflow: hidden;
  background: var(--rin-surface);
}

.cards-studio-grid {
  display: grid;
  grid-template-columns: minmax(300px, 380px) minmax(0, 1fr);
}

.cards-controls-pane {
  padding: 1.25rem;
  border-right: 1px solid var(--rin-border);
  overflow-x: auto;
}

.cards-field {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  min-width: 0;
}

.cards-field-label {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--rin-text-muted);
}

.cards-stats-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.5rem;
  padding-top: 0.85rem;
  border-top: 1px solid var(--rin-border);
}

.cards-stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
  min-width: 0;
}

.cards-stat-value {
  font-size: 1rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--rin-text);
}

.cards-stat-label {
  font-size: 0.72rem;
  color: var(--rin-text-muted);
  white-space: nowrap;
}

@media (max-width: 880px) {
  .cards-studio-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .cards-controls-pane {
    border-right: none;
    border-bottom: 1px solid var(--rin-border);
  }
}
</style>

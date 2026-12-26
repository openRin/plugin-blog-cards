<script setup lang="ts">
import {
  RinCard,
  RinColumn,
  RinInput,
  RinSegmented,
  type RinSegmentedOption,
  RinSelect,
  type RinSelectOption,
} from "@openrin/ui";
import { ChevronDown } from "lucide-vue-next";
import { computed } from "vue";
import type { BadgeMetric, CardKind } from "../lib/types.ts";
import StudioPreviewPane from "./StudioPreviewPane.vue";
import ThemeSwatchPicker, { type ThemeSwatchOption } from "./ThemeSwatchPicker.vue";
import { type StudioLocaleOption, type StudioPathMode, useBlogCardsStudio } from "./use-studio.ts";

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
  copiedKind,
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

const themeOptions = computed<ThemeSwatchOption[]>(() => [
  { value: "light", label: t("blogCards.themeLight"), swatch: "#ffffff", bordered: true },
  { value: "dark", label: t("blogCards.themeDark"), swatch: "#0f172a" },
  { value: "rose", label: t("blogCards.themeRose"), swatch: "#e11d48" },
  { value: "slate", label: t("blogCards.themeSlate"), swatch: "#27272a" },
]);

const localeOptions = computed<RinSelectOption[]>(() => [
  { value: "auto", label: t("blogCards.localeAuto") },
  { value: "en", label: t("blogCards.localeEn") },
  { value: "zh-CN", label: t("blogCards.localeZhCN") },
  { value: "zh-TW", label: t("blogCards.localeZhTW") },
  { value: "ja", label: t("blogCards.localeJa") },
]);

const limitOptions: RinSelectOption[] = ["1", "2", "3", "4", "5"].map((value) => ({
  value,
  label: value,
}));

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
  (meta.value?.recentPosts ?? []).map((item) => ({ value: item.slug, label: item.title })),
);
</script>

<template>
  <RinCard variant="bordered" padding="none" class="cards-studio-card">
    <div class="cards-studio-grid">
      <div class="cards-controls-pane">
        <div class="cards-pane-header">
          <h3 class="cards-section-title">{{ t("blogCards.configTitle") }}</h3>
        </div>

        <RinColumn :gap="4" class="cards-controls-body">
          <div class="cards-field cards-seg-4">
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
            <ThemeSwatchPicker
              v-model="theme"
              :options="themeOptions"
              :aria-label="t('blogCards.themeLabel')"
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
                spellcheck="false"
                :placeholder="t('blogCards.slugPlaceholder')"
                :aria-label="t('blogCards.slugPlaceholder')"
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
        </RinColumn>

        <details class="cards-advanced">
          <summary class="cards-advanced-summary">
            <span>{{ t("blogCards.advancedOptions") }}</span>
            <ChevronDown :size="14" class="cards-advanced-chevron" aria-hidden="true" />
          </summary>
          <div class="cards-field cards-seg-2 cards-advanced-body">
            <label class="cards-field-label">{{ t("blogCards.pathModeLabel") }}</label>
            <RinSegmented
              :model-value="pathMode"
              :options="pathModeOptions"
              size="sm"
              :aria-label="t('blogCards.pathModeLabel')"
              @update:model-value="pathMode = $event as StudioPathMode"
            />
          </div>
        </details>
      </div>

      <StudioPreviewPane
        :preview-src="previewSrc"
        :preview-error="previewError"
        :preview-loading="previewLoading"
        :is-dark-stage="isDarkStage"
        :snippets="snippets"
        :copied-kind="copiedKind"
        @refresh="refreshPreview"
        @load="onPreviewLoad"
        @error="onPreviewError"
        @copy="copySnippet"
      />
    </div>
  </RinCard>
</template>

<style scoped lang="less">
.cards-studio-card {
  width: 100%;
  overflow: hidden;
  background: var(--rin-surface);
}
.cards-studio-grid {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
}
.cards-controls-pane {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.25rem;
  border-right: 1px solid var(--rin-border);
  min-width: 0;
}
.cards-pane-header {
  display: flex;
  align-items: center;
  min-height: 2rem;
}
.cards-section-title {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--rin-text);
}
.cards-controls-body {
  width: 100%;
}
.cards-field {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  width: 100%;
  min-width: 0;
  :deep(.rin-select),
  :deep(.rin-select-trigger),
  :deep(.rin-input) {
    width: 100%;
  }
}
.cards-field-label {
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--rin-text-muted);
}
.cards-seg-4 :deep(.rin-segmented) {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  width: 100%;
}
.cards-seg-2 :deep(.rin-segmented) {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  width: 100%;
}
.cards-seg-4 :deep(.rin-segmented-btn),
.cards-seg-2 :deep(.rin-segmented-btn) {
  justify-content: center;
  padding: 0 0.35rem;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cards-seg-2 :deep(.rin-segmented-btn) {
  font-size: 0.6875rem;
}
.cards-advanced {
  margin-top: auto;
  padding-top: 0.85rem;
  border-top: 1px solid var(--rin-border);
}
.cards-advanced-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-radius: var(--rin-radius-sm);
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--rin-text-muted);
  cursor: pointer;
  list-style: none;
  user-select: none;
  transition: color var(--rin-motion-fast);
  &::-webkit-details-marker {
    display: none;
  }
  &:hover {
    color: var(--rin-text);
  }
  &:focus-visible {
    outline: 2px solid var(--rin-accent);
    outline-offset: 2px;
  }
}
.cards-advanced-chevron {
  transition: transform var(--rin-motion-fast);
}
.cards-advanced[open] .cards-advanced-chevron {
  transform: rotate(180deg);
}
.cards-advanced-body {
  margin-top: 0.75rem;
}
@media (max-width: 900px) {
  .cards-studio-grid {
    grid-template-columns: 1fr;
  }
  .cards-controls-pane {
    border-right: none;
    border-bottom: 1px solid var(--rin-border);
  }
}
@media (prefers-reduced-motion: reduce) {
  .cards-advanced-summary,
  .cards-advanced-chevron {
    transition: none;
  }
}
</style>

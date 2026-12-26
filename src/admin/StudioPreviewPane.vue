<script setup lang="ts">
import { useAdminI18n } from "@openrin/admin-runtime";
import { RinButton, RinColumn, RinRow, RinSegmented, type RinSegmentedOption } from "@openrin/ui";
import { Check, Copy, ExternalLink, RefreshCw } from "lucide-vue-next";
import { computed, ref } from "vue";
import type { CardSnippetBundle } from "../lib/types.ts";
import type { StudioSnippetKind } from "./use-studio.ts";

const props = defineProps<{
  previewSrc: string;
  previewError: boolean;
  previewLoading: boolean;
  isDarkStage: boolean;
  snippets: CardSnippetBundle;
  copiedKind: StudioSnippetKind | null;
}>();

const emit = defineEmits<{
  refresh: [];
  load: [];
  error: [];
  copy: [kind: StudioSnippetKind];
}>();

const { t } = useAdminI18n();
const snippetTab = ref<StudioSnippetKind>("markdown");

const snippetOptions = computed<RinSegmentedOption[]>(() => [
  { value: "markdown", label: t("blogCards.markdownLabel") },
  { value: "html", label: t("blogCards.htmlLabel") },
  { value: "url", label: t("blogCards.tabUrl") },
]);

const activeSnippet = computed<string>(() => {
  if (snippetTab.value === "html") return props.snippets.html;
  if (snippetTab.value === "url") return props.snippets.url;
  return props.snippets.markdown;
});

const isActiveCopied = computed<boolean>(() => props.copiedKind === snippetTab.value);
</script>

<template>
  <div class="cards-preview-pane">
    <RinColumn :gap="4">
      <RinRow :gap="2" align="center" justify="between" wrap class="cards-pane-header">
        <h3 class="cards-section-title">{{ t("blogCards.previewTitle") }}</h3>
        <RinRow :gap="2" align="center" wrap>
          <span class="cards-cache-note">{{ t("blogCards.cacheBadge") }}</span>
          <RinButton type="button" variant="ghost" size="sm" @click="emit('refresh')">
            <RefreshCw :size="14" />
            <span>{{ t("blogCards.refreshPreview") }}</span>
          </RinButton>
          <a
            :href="snippets.url"
            target="_blank"
            rel="noopener noreferrer"
            class="cards-open-link"
          >
            <ExternalLink :size="14" />
            <span>{{ t("blogCards.openRaw") }}</span>
          </a>
        </RinRow>
      </RinRow>

      <div
        class="cards-preview-stage"
        :class="{ 'cards-preview-stage--dark': !isDarkStage }"
      >
        <img
          v-if="!previewError"
          :key="previewSrc"
          :src="previewSrc"
          :alt="snippets.alt"
          class="cards-preview-image"
          :class="{ 'cards-preview-image--loading': previewLoading }"
          @load="emit('load')"
          @error="emit('error')"
        />
        <p v-else class="cards-preview-error">
          {{ t("blogCards.previewError") }}
        </p>
      </div>

      <div class="cards-embed-section">
        <RinRow :gap="2" align="center" justify="between" wrap>
          <h3 class="cards-section-title">{{ t("blogCards.embedTitle") }}</h3>
          <RinRow :gap="2" align="center" wrap>
            <RinSegmented
              :model-value="snippetTab"
              :options="snippetOptions"
              size="sm"
              :aria-label="t('blogCards.embedTitle')"
              @update:model-value="snippetTab = $event as StudioSnippetKind"
            />
            <RinButton
              type="button"
              variant="secondary"
              size="sm"
              @click="emit('copy', snippetTab)"
            >
              <Check v-if="isActiveCopied" :size="13" />
              <Copy v-else :size="13" />
              <span>{{ isActiveCopied ? t("blogCards.copiedShort") : t("blogCards.copy") }}</span>
            </RinButton>
          </RinRow>
        </RinRow>

        <div class="cards-embed-box">
          <code>{{ activeSnippet }}</code>
        </div>
      </div>
    </RinColumn>
  </div>
</template>

<style scoped lang="less">
.cards-preview-pane {
  padding: 1.25rem;
  min-width: 0;
}

.cards-pane-header {
  min-height: 2rem;
}

.cards-section-title {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--rin-text);
}

.cards-cache-note {
  font-size: 0.75rem;
  color: var(--rin-text-muted);
  white-space: nowrap;
}

.cards-preview-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 224px;
  padding: 2rem 1.5rem;
  border-radius: var(--rin-radius-md);
  background-color: var(--rin-surface-subtle);
  background-image: radial-gradient(
    color-mix(in srgb, var(--rin-border) 85%, transparent) 1px,
    transparent 1px
  );
  background-size: 16px 16px;
  border: 1px solid color-mix(in srgb, var(--rin-border) 65%, transparent);
  overflow-x: auto;
  transition: background-color var(--rin-motion-fast), border-color var(--rin-motion-fast);
}

.cards-preview-stage--dark {
  background-color: #0b1120;
  background-image: radial-gradient(rgba(148, 163, 184, 0.22) 1px, transparent 1px);
  border-color: #1e293b;
}

.cards-preview-image {
  display: block;
  max-width: 100%;
  height: auto;
  transition: opacity var(--rin-motion-fast);
}

.cards-preview-image--loading {
  opacity: 0.65;
}

.cards-preview-error {
  margin: 0;
  font-size: 0.8125rem;
  color: var(--rin-text-muted);
  text-align: center;
}

.cards-open-link {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.35rem 0.6rem;
  border-radius: var(--rin-radius-sm);
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--rin-text-muted);
  text-decoration: none;
  white-space: nowrap;
  transition: color var(--rin-motion-fast), background-color var(--rin-motion-fast);

  &:hover {
    color: var(--rin-text);
    background: var(--rin-surface-muted);
  }

  &:focus-visible {
    outline: 2px solid var(--rin-accent);
    outline-offset: 2px;
  }
}

.cards-embed-section {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  padding-top: 1rem;
  border-top: 1px solid var(--rin-border);
}

.cards-embed-box {
  padding: 0.75rem 0.9rem;
  border: 1px solid var(--rin-border);
  border-radius: var(--rin-radius-md);
  background: var(--rin-surface-subtle);
  font-family: var(--rin-font-mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace);
  font-size: 0.78rem;
  line-height: 1.55;
  color: var(--rin-text);
  white-space: pre-wrap;
  word-break: break-all;
  user-select: all;
}

@media (prefers-reduced-motion: reduce) {
  .cards-preview-stage,
  .cards-preview-image,
  .cards-open-link {
    transition: none;
  }
}
</style>

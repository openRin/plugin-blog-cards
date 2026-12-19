<script setup lang="ts">
import { useAdminI18n } from "@openrin/admin-runtime";
import { RinButton, RinCode, RinColumn, RinRow } from "@openrin/ui";
import { Copy, ExternalLink, RefreshCw } from "lucide-vue-next";
import type { CardSnippetBundle } from "../lib/types.ts";

defineProps<{
  previewSrc: string;
  previewError: boolean;
  previewLoading: boolean;
  isDarkStage: boolean;
  snippets: CardSnippetBundle;
}>();

const emit = defineEmits<{
  refresh: [];
  load: [];
  error: [];
  copy: [kind: "markdown" | "html" | "url"];
}>();

const { t } = useAdminI18n();
</script>

<template>
  <div class="cards-preview-pane">
    <RinColumn :gap="4">
      <RinRow :gap="2" align="center" justify="between" wrap>
        <h3 class="cards-section-title">{{ t("blogCards.previewTitle") }}</h3>
        <RinRow :gap="1" align="center">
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

      <div class="cards-snippets">
        <h3 class="cards-section-title">{{ t("blogCards.embedTitle") }}</h3>

        <div class="cards-snippet-row">
          <RinRow :gap="2" align="center" justify="between">
            <span class="cards-field-label">{{ t("blogCards.markdownLabel") }}</span>
            <RinButton type="button" variant="ghost" size="sm" @click="emit('copy', 'markdown')">
              <Copy :size="13" />
              <span>{{ t("blogCards.copy") }}</span>
            </RinButton>
          </RinRow>
          <RinCode :code="snippets.markdown" variant="block" />
        </div>

        <div class="cards-snippet-row">
          <RinRow :gap="2" align="center" justify="between">
            <span class="cards-field-label">{{ t("blogCards.htmlLabel") }}</span>
            <RinButton type="button" variant="ghost" size="sm" @click="emit('copy', 'html')">
              <Copy :size="13" />
              <span>{{ t("blogCards.copy") }}</span>
            </RinButton>
          </RinRow>
          <RinCode :code="snippets.html" variant="block" />
        </div>

        <div class="cards-snippet-row">
          <RinRow :gap="2" align="center" justify="between">
            <span class="cards-field-label">{{ t("blogCards.urlLabel") }}</span>
            <RinButton type="button" variant="ghost" size="sm" @click="emit('copy', 'url')">
              <Copy :size="13" />
              <span>{{ t("blogCards.copy") }}</span>
            </RinButton>
          </RinRow>
          <RinCode :code="snippets.url" variant="row" />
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

.cards-section-title {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--rin-text);
}

.cards-field-label {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--rin-text-muted);
}

.cards-preview-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 196px;
  padding: 1.5rem;
  border: 1px solid var(--rin-border);
  border-radius: var(--rin-radius-md);
  background: var(--rin-surface-subtle);
  overflow-x: auto;
  transition: background-color var(--rin-motion-fast);
}

.cards-preview-stage--dark {
  background: #0b1120;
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
  font-size: 0.85rem;
  color: var(--rin-text-muted);
  text-align: center;
}

.cards-open-link {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.35rem 0.65rem;
  border-radius: var(--rin-radius-sm);
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--rin-text-muted);
  text-decoration: none;
  transition: color var(--rin-motion-fast), background-color var(--rin-motion-fast);

  &:hover {
    color: var(--rin-text);
    background: var(--rin-surface-muted);
  }
}

.cards-snippets {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  padding-top: 0.85rem;
  border-top: 1px solid var(--rin-border);
}

.cards-snippet-row {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  min-width: 0;
}
</style>

<script setup lang="ts">
import type { CardThemeName } from "../lib/types.ts";

export interface ThemeSwatchOption {
  readonly value: CardThemeName;
  readonly label: string;
  readonly swatch: string;
  readonly bordered?: boolean;
}

defineProps<{
  modelValue: CardThemeName;
  options: readonly ThemeSwatchOption[];
  ariaLabel: string;
}>();

const emit = defineEmits<{
  "update:modelValue": [value: CardThemeName];
}>();
</script>

<template>
  <div class="cards-theme-grid" role="group" :aria-label="ariaLabel">
    <button
      v-for="item in options"
      :key="item.value"
      type="button"
      class="cards-theme-btn"
      :class="{ 'cards-theme-btn--active': modelValue === item.value }"
      :aria-pressed="modelValue === item.value"
      @click="emit('update:modelValue', item.value)"
    >
      <span
        class="cards-theme-swatch"
        :class="{ 'cards-theme-swatch--bordered': item.bordered }"
        :style="{ backgroundColor: item.swatch }"
        aria-hidden="true"
      />
      <span class="cards-theme-name">{{ item.label }}</span>
    </button>
  </div>
</template>

<style scoped lang="less">
.cards-theme-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.25rem;
  width: 100%;
}

.cards-theme-btn {
  appearance: none;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.28rem;
  height: var(--rin-control-h-sm);
  padding: 0 0.25rem;
  min-width: 0;
  border: 1px solid var(--rin-border);
  border-radius: var(--rin-radius-md);
  background: var(--rin-surface);
  color: var(--rin-text-muted);
  font-size: 0.72rem;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
  white-space: nowrap;
  transition:
    border-color var(--rin-motion-fast),
    box-shadow var(--rin-motion-fast),
    color var(--rin-motion-fast);

  &:hover {
    border-color: var(--rin-text-muted);
    color: var(--rin-text);
  }

  &:focus-visible {
    outline: 2px solid transparent;
    outline-offset: 2px;
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--rin-accent) 35%, transparent);
  }
}

.cards-theme-btn--active {
  border-color: var(--rin-accent);
  box-shadow: 0 0 0 1px var(--rin-accent);
  color: var(--rin-text);
}

.cards-theme-swatch {
  flex: 0 0 auto;
  width: 10px;
  height: 10px;
  border-radius: 999px;
}

.cards-theme-swatch--bordered {
  border: 1px solid var(--rin-border);
}

.cards-theme-name {
  overflow: hidden;
  text-overflow: ellipsis;
}

@media (prefers-reduced-motion: reduce) {
  .cards-theme-btn {
    transition: none;
  }
}
</style>

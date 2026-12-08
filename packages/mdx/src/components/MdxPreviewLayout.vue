<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from 'reka-ui';
import DlMdxOutline from './DlMdxOutline.vue';
import type { DlMdxOutlineItem } from './dl-mdx.outline';

defineProps<{
  enabled: boolean;
  items: readonly DlMdxOutlineItem[];
  initiallyCollapsed: boolean;
  hasCode: boolean;
}>();

const open = defineModel<boolean>('open', { required: true });
const emit = defineEmits<{ select: [id: string]; foldAll: [collapsed: boolean] }>();
const menuOpen = ref(false);
const outlineId = useId();
const toggleLabel = computed(() => {
  if (open.value) return '隐藏本页目录';
  return '显示本页目录';
});

function toggleOutline() {
  open.value = !open.value;
}

function selectFromMenu(id: string) {
  menuOpen.value = false;
  emit('select', id);
}
</script>

<template>
  <div v-if="enabled" class="dl-mdx__preview-layout">
    <slot />
    <aside v-if="items.length" class="dl-mdx__preview-outline" aria-label="本页目录">
      <div class="dl-mdx__preview-outline-bar">
        <span v-if="open">本页目录</span>
        <button
          type="button"
          class="dl-mdx__document-menu-trigger dl-mdx__outline-toggle"
          :aria-label="toggleLabel"
          :title="toggleLabel"
          :aria-controls="outlineId"
          :aria-expanded="open"
          @click="toggleOutline"
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="2" y="3" width="12" height="10" rx="1" />
            <path d="M9 3v10m2-7h1m-1 2h1m-1 2h1" />
          </svg>
        </button>
      </div>
      <div v-show="open" :id="outlineId" class="dl-mdx__preview-outline-list">
        <DlMdxOutline
          :items="items"
          :initially-collapsed="initiallyCollapsed"
          :has-code="hasCode"
          @select="emit('select', $event)"
          @fold-all="emit('foldAll', $event)"
        />
      </div>
      <PopoverRoot v-model:open="menuOpen">
        <PopoverTrigger class="dl-mdx__document-menu-trigger dl-mdx__outline-menu-trigger" aria-label="打开本页目录" title="本页目录">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" aria-hidden="true">
            <path d="M6 4h7M6 8h7m-7 4h7M3 4h.1M3 8h.1M3 12h.1" />
          </svg>
        </PopoverTrigger>
        <PopoverPortal>
          <PopoverContent class="dl-mdx__document-menu dl-mdx__outline-popover" side="left" align="start" :side-offset="6" aria-label="本页目录">
            <DlMdxOutline
              :items="items"
              :initially-collapsed="initiallyCollapsed"
              :has-code="hasCode"
              @select="selectFromMenu"
              @fold-all="emit('foldAll', $event)"
            />
          </PopoverContent>
        </PopoverPortal>
      </PopoverRoot>
    </aside>
  </div>
  <slot v-else />
</template>

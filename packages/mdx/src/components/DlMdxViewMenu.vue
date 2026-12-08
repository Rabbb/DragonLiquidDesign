<script setup lang="ts">
import { computed } from 'vue';
import {
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItemIndicator,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuRoot,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from 'reka-ui';
import { dlMdxModeLabels, dlMdxModeOptions } from './dl-mdx-modes';
import type { DlMdxMode } from './dl-mdx.types';
import { dlMdxRulerModes, type DlMdxRulerMode } from './dl-mdx-view-settings';

const props = withDefaults(defineProps<{
  modeOptions?: typeof dlMdxModeOptions;
  outlineVisible?: boolean;
  showRuler?: boolean;
}>(), { modeOptions: () => dlMdxModeOptions, outlineVisible: undefined });

const mode = defineModel<DlMdxMode>('mode');
const rulerVisible = defineModel<boolean>('rulerVisible', { default: true });
const rulerMode = defineModel<DlMdxRulerMode>('rulerMode', { default: 'width' });
const emit = defineEmits<{ toggleOutline: [] }>();

const label = computed(() => {
  if (!mode.value) return '视图';
  return `视图 · ${dlMdxModeLabels[mode.value]}`;
});
const accessibleLabel = computed(() => {
  if (!mode.value) return '视图';
  return `视图：${dlMdxModeLabels[mode.value]}`;
});
const hasOutline = computed(() => props.outlineVisible !== undefined);

function selectMode(value: unknown) {
  const option = props.modeOptions.find((item) => item.value === value);
  if (option) mode.value = option.value;
}

function selectRulerMode(value: unknown) {
  const option = dlMdxRulerModes.find((item) => item.value === value);
  if (option) rulerMode.value = option.value;
}

function changeRulerVisibility(value: unknown) {
  rulerVisible.value = value === true;
}
</script>

<template>
  <DropdownMenuRoot>
    <DropdownMenuTrigger v-if="$slots.trigger" as-child>
      <slot name="trigger" :label="label" :accessibleLabel="accessibleLabel" />
    </DropdownMenuTrigger>
    <DropdownMenuTrigger v-else class="dl-mdx__document-menu-trigger dl-mdx__mode-trigger" :aria-label="accessibleLabel">
      {{ label }}
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m4 6 4 4 4-4" />
      </svg>
    </DropdownMenuTrigger>
    <DropdownMenuPortal>
      <DropdownMenuContent class="dl-mdx__document-menu" align="end" :side-offset="6" aria-label="视图">
        <DropdownMenuRadioGroup v-if="mode" :model-value="mode" @update:model-value="selectMode">
          <DropdownMenuRadioItem v-for="option in modeOptions" :key="option.value" :value="option.value">
            {{ option.label }}
            <DropdownMenuItemIndicator class="dl-mdx__menu-check" aria-hidden="true" />
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator v-if="mode && (hasOutline || showRuler)" class="dl-mdx__view-separator" />
        <DropdownMenuCheckboxItem v-if="hasOutline" :model-value="outlineVisible" @update:model-value="emit('toggleOutline')">
          大纲
          <DropdownMenuItemIndicator class="dl-mdx__menu-check" aria-hidden="true" />
        </DropdownMenuCheckboxItem>
        <DropdownMenuSub v-if="showRuler">
          <DropdownMenuSubTrigger class="dl-mdx__menu-sub-trigger">
            刻度线
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m6 4 4 4-4 4" />
            </svg>
          </DropdownMenuSubTrigger>
          <DropdownMenuPortal>
            <DropdownMenuSubContent class="dl-mdx__document-menu" :side-offset="5" aria-label="刻度线">
              <DropdownMenuCheckboxItem :model-value="rulerVisible" @update:model-value="changeRulerVisibility">
                显示刻度线
                <DropdownMenuItemIndicator class="dl-mdx__menu-check" aria-hidden="true" />
              </DropdownMenuCheckboxItem>
              <DropdownMenuSeparator class="dl-mdx__view-separator" />
              <DropdownMenuRadioGroup :model-value="rulerMode" @update:model-value="selectRulerMode">
                <DropdownMenuRadioItem v-for="option in dlMdxRulerModes" :key="option.value" :value="option.value">
                  {{ option.label }}
                  <DropdownMenuItemIndicator class="dl-mdx__menu-check" aria-hidden="true" />
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuPortal>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>

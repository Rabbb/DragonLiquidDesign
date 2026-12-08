<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { SliderRoot, SliderThumb } from 'reka-ui';
import { dlMdxPreviewWidth, type DlMdxRulerMode } from './dl-mdx-view-settings';

const props = withDefaults(defineProps<{ min?: number; max?: number; step?: number; mode?: DlMdxRulerMode }>(), {
  min: dlMdxPreviewWidth.min,
  max: dlMdxPreviewWidth.max,
  step: 20,
  mode: 'width',
});
type RulerSide = 'left' | 'right';
const width = defineModel<number>({ required: true });
const emit = defineEmits<{ commit: [width: number] }>();
const track = ref<HTMLElement>();
const trackWidth = ref(0);
const activeAxis = ref<RulerSide>();
const resizeKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'];

watch(track, (element, _previous, onCleanup) => {
  if (!element) return;
  trackWidth.value = element.clientWidth;
  const observer = new ResizeObserver(([entry]) => { trackWidth.value = entry.contentRect.width; });
  observer.observe(element);
  onCleanup(() => observer.disconnect());
}, { flush: 'post' });

const maximum = computed(() => {
  const available = trackWidth.value || props.max;
  return Math.max(1, Math.floor(Math.min(available, props.max)));
});
const minimum = computed(() => Math.min(props.min, maximum.value - 1));
const disabled = computed(() => maximum.value <= props.min);
const selected = computed(() => Math.min(maximum.value, Math.max(minimum.value, width.value)));
const handleValues = computed(() => [selected.value]);
const effectiveWidth = computed(() => `${selected.value} px`);
const maxTrackWidth = computed(() => `${props.max}px`);
const handleRangeWidth = computed(() => {
  const fraction = (maximum.value - minimum.value) / (maximum.value * 2);
  return `${fraction * 100}%`;
});
const ticks = computed(() => {
  const halfWidth = maximum.value / 2;
  const marks: Array<{ position: string; label?: number }> = [];
  for (let offset = 20; offset <= halfWidth; offset += 20) {
    let label: number | undefined;
    if (offset % 100 === 0 && offset + 12 <= halfWidth) {
      label = offset;
      if (props.mode === 'width') label = offset * 2;
    }
    const percentage = (offset / halfWidth) * 100;
    marks.push({ position: `${percentage}%`, label });
  }
  return marks;
});

function readHandle(values: number[] | undefined) {
  const fullWidth = values?.[0];
  if (fullWidth === undefined || !Number.isFinite(fullWidth)) return;
  return fullWidth;
}

function moveHandle(values: number[] | undefined) {
  const fullWidth = readHandle(values);
  if (fullWidth !== undefined) width.value = fullWidth;
}

function commitHandle(values: number[] | undefined) {
  const fullWidth = readHandle(values);
  if (fullWidth !== undefined) emit('commit', fullWidth);
}

function startPointer(side: RulerSide, event: PointerEvent) {
  if (disabled.value || event.button !== 0) return;
  activeAxis.value = side;
}

function startKeyboard(side: RulerSide, event: KeyboardEvent) {
  if (disabled.value || !resizeKeys.includes(event.key)) return;
  activeAxis.value = side;
}

function endAdjustment(side: RulerSide) {
  if (activeAxis.value === side) activeAxis.value = undefined;
}

function endKeyboard(side: RulerSide, event: KeyboardEvent) {
  if (resizeKeys.includes(event.key)) endAdjustment(side);
}

const handles = [
  { side: 'left', direction: 'rtl', label: '左侧宽度控制器' },
  { side: 'right', direction: 'ltr', label: '右侧宽度控制器' },
] as const;
</script>

<template>
  <div class="dl-mdx-width-ruler" :data-mode="mode" role="group" aria-label="阅读宽度">
    <div ref="track" class="dl-mdx-width-ruler__scale" :style="{ maxWidth: maxTrackWidth }">
      <div class="dl-mdx-width-ruler__ticks" aria-hidden="true">
        <div
          v-for="handle in handles"
          :key="handle.side"
          class="dl-mdx-width-ruler__axis"
          :data-side="handle.side"
          :data-active="activeAxis === handle.side"
        >
          <span
            v-for="tick in ticks"
            :key="tick.position"
            class="dl-mdx-width-ruler__tick"
            :class="{ 'is-major': tick.label !== undefined }"
            :style="{ '--tick-position': tick.position }"
          >{{ tick.label }}</span>
        </div>
        <span class="dl-mdx-width-ruler__zero dl-mdx-width-ruler__tick is-major">0</span>
      </div>
      <SliderRoot
        v-for="handle in handles"
        :key="handle.side"
        :class="`dl-mdx-width-ruler__handle-track is-${handle.side}`"
        :style="{ width: handleRangeWidth }"
        :dir="handle.direction"
        :min="minimum"
        :max="maximum"
        :step="step"
        :disabled="disabled"
        :model-value="handleValues"
        thumb-alignment="overflow"
        @update:model-value="moveHandle"
        @value-commit="commitHandle"
        @pointerdown="startPointer(handle.side, $event)"
        @pointerup="endAdjustment(handle.side)"
        @pointercancel="endAdjustment(handle.side)"
        @lostpointercapture="endAdjustment(handle.side)"
        @keydown="startKeyboard(handle.side, $event)"
        @keyup="endKeyboard(handle.side, $event)"
        @focusout="endAdjustment(handle.side)"
      >
        <SliderThumb class="dl-mdx-width-ruler__handle" :aria-label="handle.label" :aria-valuetext="effectiveWidth">
          <span class="dl-mdx-width-ruler__value" aria-hidden="true">{{ effectiveWidth }}</span>
        </SliderThumb>
      </SliderRoot>
    </div>
  </div>
</template>

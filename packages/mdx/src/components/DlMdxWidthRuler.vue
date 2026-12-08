<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { SliderRoot, SliderThumb } from 'reka-ui';
import { dlMdxPreviewWidth } from './dl-mdx-view-settings';

const props = withDefaults(defineProps<{ min?: number; max?: number; step?: number }>(), {
  min: dlMdxPreviewWidth.min,
  max: dlMdxPreviewWidth.max,
  step: 20,
});
const width = defineModel<number>({ required: true });
const emit = defineEmits<{ commit: [width: number] }>();
const track = ref<HTMLElement>();
const trackWidth = ref(0);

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
  const marks: Array<{ position: string; label?: number }> = [{ position: '50%', label: 0 }];
  for (let offset = 20; offset <= halfWidth; offset += 20) {
    let label: number | undefined;
    if (offset % 100 === 0 && offset + 12 <= halfWidth) label = offset * 2;
    const distance = (offset / halfWidth) * 50;
    marks.push({ position: `${50 - distance}%`, label });
    marks.push({ position: `${50 + distance}%`, label });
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

const handles = [
  { side: 'left', direction: 'rtl', label: '左侧宽度控制器' },
  { side: 'right', direction: 'ltr', label: '右侧宽度控制器' },
] as const;
</script>

<template>
  <div class="dl-mdx-width-ruler" role="group" aria-label="阅读宽度">
    <div ref="track" class="dl-mdx-width-ruler__scale" :style="{ maxWidth: maxTrackWidth }">
      <div class="dl-mdx-width-ruler__ticks" aria-hidden="true">
        <span
          v-for="tick in ticks"
          :key="tick.position"
          class="dl-mdx-width-ruler__tick"
          :class="{ 'is-major': tick.label !== undefined }"
          :style="{ left: tick.position }"
        >{{ tick.label }}</span>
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
      >
        <SliderThumb class="dl-mdx-width-ruler__handle" :aria-label="handle.label" :aria-valuetext="effectiveWidth">
          <span class="dl-mdx-width-ruler__value" aria-hidden="true">{{ effectiveWidth }}</span>
        </SliderThumb>
      </SliderRoot>
    </div>
  </div>
</template>

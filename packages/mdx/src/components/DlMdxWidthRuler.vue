<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { SliderRoot, SliderThumb } from 'reka-ui';

const props = withDefaults(defineProps<{ min?: number; max?: number; step?: number }>(), {
  min: 240,
  max: 1280,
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
  return Math.max(1, Math.floor(Math.min(available, props.max) / 2));
});
const requestedMinimum = computed(() => Math.floor(props.min / 2));
const minimum = computed(() => Math.min(requestedMinimum.value, maximum.value - 1));
const disabled = computed(() => maximum.value <= requestedMinimum.value);
const step = computed(() => Math.max(1, props.step / 2));
const selected = computed(() => Math.min(maximum.value, Math.max(minimum.value, width.value / 2)));
const handleValues = computed(() => [selected.value]);
const effectiveWidth = computed(() => `${selected.value * 2} px`);
const maxTrackWidth = computed(() => `${props.max}px`);
const handleRangeWidth = computed(() => {
  const fraction = (maximum.value - minimum.value) / (maximum.value * 2);
  return `${fraction * 100}%`;
});
const ticks = computed(() => {
  const halfWidth = maximum.value;
  const marks: Array<{ position: string; label?: number }> = [{ position: '50%', label: 0 }];
  for (let offset = 20; offset <= halfWidth; offset += 20) {
    let label: number | undefined;
    if (offset % 100 === 0 && offset + 12 <= halfWidth) label = offset;
    const distance = (offset / halfWidth) * 50;
    marks.push({ position: `${50 - distance}%`, label });
    marks.push({ position: `${50 + distance}%`, label });
  }
  return marks;
});

function readHandle(values: number[] | undefined) {
  const halfWidth = values?.[0];
  if (halfWidth === undefined || !Number.isFinite(halfWidth)) return;
  const fullWidth = halfWidth * 2;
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
        <SliderThumb class="dl-mdx-width-ruler__handle" :aria-label="handle.label" :aria-valuetext="effectiveWidth" />
      </SliderRoot>
    </div>
  </div>
</template>

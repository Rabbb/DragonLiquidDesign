<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import DlButton from './DlButton.vue';
import DlIconButton from './DlIconButton.vue';
import { rememberWorkspaceTracks, restoreWorkspaceTracks, type DlWorkspaceGridLayout } from './workspace-grid-tracks';

type Axis = 'columns' | 'rows';
const props = defineProps<{ layout: DlWorkspaceGridLayout; transposeRevision?: number; storageKey?: string }>();
const emit = defineEmits<{ swap: [first: number, second: number] }>();
const axes = ['columns', 'rows'] as const;
const gutter = 6;
const grid = ref<HTMLElement>();
const columns = ref<number[]>([]);
const rows = ref<number[]>([]);
const cells = computed(() => props.layout.columns * props.layout.rows);

function tracks(sizes: number[]) {
  const segments = sizes.map(size => `minmax(0, ${size}fr)`);
  return segments.join(` ${gutter}px `);
}

function cellPosition(index: number) {
  const column = index % props.layout.columns;
  const row = Math.floor(index / props.layout.columns);
  return { gridColumn: column * 2 + 1, gridRow: row * 2 + 1 };
}

function segmentCount(axis: Axis) {
  if (axis === 'columns') return props.layout.rows;
  return props.layout.columns;
}

function splitterPosition(axis: Axis, index: number, segment: number) {
  const boundaryTrack = index * 2;
  const paneTrack = segment * 2 - 1;
  if (axis === 'columns') return { gridColumn: boundaryTrack, gridRow: paneTrack };
  return { gridRow: boundaryTrack, gridColumn: paneTrack };
}

function swapAcross(axis: Axis, index: number, segment: number) {
  const columnCount = props.layout.columns;
  let first = (index - 1) * columnCount + segment - 1;
  let second = first + columnCount;
  if (axis === 'columns') {
    first = (segment - 1) * columnCount + index - 1;
    second = first + 1;
  }
  emit('swap', first, second);
}

function axisSizes(axis: Axis) {
  if (axis === 'columns') return columns.value;
  return rows.value;
}

function axisLabel(axis: Axis) {
  if (axis === 'columns') return '调整分区宽度';
  return '调整分区高度';
}

function swapLabel(axis: Axis) {
  if (axis === 'columns') return '交换左右分区';
  return '交换上下分区';
}

function splitterOrientation(axis: Axis) {
  if (axis === 'columns') return 'vertical';
  return 'horizontal';
}

function splitterPercent(axis: Axis, index: number) {
  const sizes = axisSizes(axis);
  const left = sizes[index - 1];
  return Math.round(left * 100 / (left + sizes[index]));
}

type Resize = {
  axis: Axis
  index: number
  start: number
  first: number
  second: number
  pairLength: number
  pointer: number
};
let resize: Resize | undefined;

function saveTracks() {
  const tracks = { columns: columns.value, rows: rows.value };
  rememberWorkspaceTracks(props.storageKey, props.layout, tracks);
}

watch([() => props.layout, () => props.transposeRevision], ([layout, revision], previous) => {
  resize = undefined;
  const previousRevision = previous?.[1];
  if (previousRevision !== undefined && previousRevision !== revision &&
    columns.value.length === layout.rows && rows.value.length === layout.columns) {
    const previousColumns = columns.value;
    columns.value = rows.value;
    rows.value = previousColumns;
    saveTracks();
    return;
  }

  const saved = restoreWorkspaceTracks(props.storageKey, layout);
  columns.value = saved.columns;
  rows.value = saved.rows;
}, { immediate: true });

function coordinate(axis: Axis, event: PointerEvent) {
  if (axis === 'columns') return event.clientX;
  return event.clientY;
}

function startResize(axis: Axis, index: number, event: PointerEvent) {
  const handle = event.currentTarget as HTMLElement;
  if (event.button !== 0 || !grid.value) return;
  event.preventDefault();
  handle.focus();
  handle.setPointerCapture(event.pointerId);
  const bounds = grid.value.getBoundingClientRect();
  const sizes = axisSizes(axis);
  const first = sizes[index - 1];
  const second = sizes[index];
  let length = bounds.height;
  if (axis === 'columns') length = bounds.width;
  length -= gutter * (sizes.length - 1);
  const total = sizes.reduce((sum, size) => sum + size, 0);
  const pairLength = length * (first + second) / total;
  resize = { axis, index, start: coordinate(axis, event), first, second, pairLength, pointer: event.pointerId };
}

function applyResize(axis: Axis, index: number, first: number, total: number, minRatio: number) {
  const sizes = axisSizes(axis);
  const min = total * minRatio;
  const next = Math.max(min, Math.min(total - min, first));
  sizes[index - 1] = next;
  sizes[index] = total - next;
}

function moveResize(event: PointerEvent) {
  if (!resize || resize.pointer !== event.pointerId || resize.pairLength <= 0) return;
  const { axis, index, start, first, second, pairLength } = resize;
  const total = first + second;
  const delta = coordinate(axis, event) - start;
  const next = first + delta * total / pairLength;
  const minRatio = Math.min(0.4, 145 / pairLength);
  applyResize(axis, index, next, total, minRatio);
}

function finishResize(event: PointerEvent) {
  if (!resize || resize.pointer !== event.pointerId) return;
  resize = undefined;
  saveTracks();
}

function resizeByKey(axis: Axis, index: number, event: KeyboardEvent) {
  let decrease = 'ArrowUp';
  let increase = 'ArrowDown';
  if (axis === 'columns') {
    decrease = 'ArrowLeft';
    increase = 'ArrowRight';
  }
  if (event.key !== decrease && event.key !== increase) return;
  event.preventDefault();
  const sizes = axisSizes(axis);
  const first = sizes[index - 1];
  const total = first + sizes[index];
  let delta = total / 20;
  if (event.key === decrease) delta = -delta;
  applyResize(axis, index, first + delta, total, 0.15);
  saveTracks();
}
</script>

<template>
  <div ref="grid" data-dl data-slot="workspace-grid" class="dl-workspace-grid"
    :style="{ gridTemplateColumns: tracks(columns), gridTemplateRows: tracks(rows) }">
    <div v-for="cell in cells" :key="cell" data-slot="workspace-cell" class="dl-workspace-cell" :style="cellPosition(cell - 1)">
      <section class="dl-workspace-pane" :data-workspace-pane="cell - 1">
        <slot :index="cell - 1" />
      </section>
      <slot name="overlay" :index="cell - 1" />
    </div>
    <template v-for="axis in axes" :key="axis">
      <template v-for="splitter in layout[axis] - 1" :key="splitter">
        <div v-for="segment in segmentCount(axis)" :key="segment" class="dl-workspace-boundary"
          :class="'dl-workspace-boundary--' + axis" :style="splitterPosition(axis, splitter, segment)">
          <DlButton variant="ghost" class="dl-workspace-splitter" role="separator"
            :aria-label="axisLabel(axis)" :aria-orientation="splitterOrientation(axis)"
            :aria-valuenow="splitterPercent(axis, splitter)" :aria-valuemin="0" :aria-valuemax="100"
            @pointerdown="startResize(axis, splitter, $event)" @pointermove="moveResize"
            @pointerup="finishResize" @pointercancel="finishResize" @lostpointercapture="finishResize"
            @keydown="resizeByKey(axis, splitter, $event)" />
          <DlIconButton variant="ghost" class="dl-workspace-swap-button" size="sm" :label="swapLabel(axis)"
            :title="swapLabel(axis)" @click="swapAcross(axis, splitter, segment)">
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M2 5h12m-3-3 3 3-3 3M14 11H2m3-3-3 3 3 3" /></svg>
          </DlIconButton>
        </div>
      </template>
    </template>
  </div>
</template>

<style scoped>
.dl-workspace-grid { display: grid; flex: 1 1 0; min-width: 0; min-height: 0; }
.dl-workspace-cell { position: relative; display: flex; min-width: 0; min-height: 0; }
.dl-workspace-pane { position: relative; display: flex; flex: 1 1 0; flex-direction: column; min-width: 0; min-height: 0; overflow: hidden; background: var(--dl-night); }
.dl-workspace-grid .dl-workspace-splitter {
  display: block; min-width: 0; min-height: 0; width: 100%; height: 100%; border: 0; border-radius: 0; padding: 0;
  touch-action: none; background: var(--dl-border);
}
.dl-workspace-grid .dl-workspace-splitter:is(:hover, :focus-visible, :active) { background: var(--dl-accent); }
.dl-workspace-boundary { position: relative; z-index: 1; min-width: 0; min-height: 0; }
.dl-workspace-boundary--columns .dl-workspace-splitter { cursor: col-resize; }
.dl-workspace-boundary--rows .dl-workspace-splitter { cursor: row-resize; }
.dl-workspace-swap-button {
  position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); opacity: 0; pointer-events: none;
  color: var(--dl-text-muted); background: var(--dl-surface-solid); border: 1px solid var(--dl-border);
}
.dl-workspace-boundary:hover .dl-workspace-swap-button, .dl-workspace-swap-button:focus-visible { opacity: 1; pointer-events: auto; }
.dl-workspace-boundary--rows :deep(svg) { transform: rotate(90deg); }
</style>

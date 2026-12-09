<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { SplitterGroup, SplitterPanel, SplitterResizeHandle } from 'reka-ui';
import MdxDialog from './MdxDialog.vue';
import { dlMdxOutlineWidth } from './dl-mdx-view-settings';

const props = defineProps<{ enabled: boolean; available: boolean; compactActive: boolean }>();
const open = defineModel<boolean>('open', { required: true });
const compactOpen = defineModel<boolean>('compactOpen', { required: true });
const width = defineModel<number>('width', { required: true });
const defaultWidth = width.value;
const container = ref<HTMLElement>();
const outline = ref<InstanceType<typeof SplitterPanel>>();
const workspaceWidth = ref(0);
const docked = computed(() => workspaceWidth.value >= 620);
const dockedOpen = computed(() => props.available && docked.value && open.value);
const compactDialog = computed({
  get: () => props.available && props.compactActive && compactOpen.value,
  set: (value) => { compactOpen.value = value; },
});
const visible = computed(() => {
  if (!props.enabled || !workspaceWidth.value) return false;
  if (docked.value) return dockedOpen.value;
  return compactDialog.value;
});

watch(container, (element, _previous, onCleanup) => {
  if (!element) return;
  workspaceWidth.value = element.clientWidth;
  const observer = new ResizeObserver(([entry]) => { workspaceWidth.value = entry.contentRect.width; });
  observer.observe(element);
  onCleanup(() => observer.disconnect());
}, { flush: 'post' });

watch([outline, dockedOpen, width, workspaceWidth], ([panel, expanded, savedWidth, available]) => {
  if (!panel || !available) return;
  if (!expanded) {
    panel.collapse();
    return;
  }
  panel.expand();
  if (Math.abs(panel.getSize() - savedWidth) > 1) panel.resize(savedWidth);
}, { flush: 'post' });

function setVisible(value: boolean) {
  if (docked.value) open.value = value;
  else compactOpen.value = value;
}

function closeCompactOutline() {
  if (!docked.value) compactOpen.value = false;
}

function onCollapse() {
  if (docked.value && props.available) open.value = false;
}

function recordWidth() {
  if (!dockedOpen.value) return;
  const size = outline.value?.getSize();
  if (size === undefined || size <= 0) return;
  const rounded = Math.round(size);
  width.value = Math.max(dlMdxOutlineWidth.min, Math.min(dlMdxOutlineWidth.max, rounded));
}

function onDragging(dragging: boolean) {
  if (!dragging) recordWidth();
}

function onResizeKey(event: KeyboardEvent) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') return;
  void nextTick(recordWidth);
}

defineExpose({ closeCompactOutline, setVisible, visible });
</script>

<template>
  <div v-if="enabled" ref="container" class="dl-mdx__outline-workspace" :data-docked="docked" :data-outline-open="dockedOpen">
    <SplitterGroup direction="horizontal" :keyboard-resize-by="2" class="dl-mdx__outline-splitter">
      <SplitterPanel :order="0" :min-size="40" class="dl-mdx__workspace">
        <slot />
      </SplitterPanel>
      <SplitterResizeHandle v-show="dockedOpen" class="dl-mdx__split-handle" aria-label="调整大纲宽度" @dragging="onDragging" @keyup="onResizeKey">
        <span />
      </SplitterResizeHandle>
      <SplitterPanel
        v-show="dockedOpen"
        ref="outline"
        :order="1"
        size-unit="px"
        :default-size="defaultWidth"
        :min-size="dlMdxOutlineWidth.min"
        :max-size="dlMdxOutlineWidth.max"
        :collapsed-size="0"
        collapsible
        class="dl-mdx__outline-side"
        @collapse="onCollapse"
      >
        <aside v-show="dockedOpen" class="dl-mdx__outline-pane" aria-label="大纲">
          <div class="dl-mdx__outline-pane-header">
            <strong>大纲</strong>
            <button type="button" class="dl-mdx__document-menu-trigger" aria-label="隐藏大纲" title="隐藏大纲" @click="setVisible(false)">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" aria-hidden="true">
                <path d="m5 5 6 6m0-6-6 6" />
              </svg>
            </button>
          </div>
          <div class="dl-mdx__outline-pane-list"><slot v-if="docked" name="outline" /></div>
        </aside>
      </SplitterPanel>
    </SplitterGroup>
    <MdxDialog v-if="!docked && workspaceWidth" v-model:open="compactDialog" title="大纲" description="按标题定位正文。">
      <slot name="outline" />
    </MdxDialog>
  </div>
  <div v-else class="dl-mdx__workspace"><slot /></div>
</template>

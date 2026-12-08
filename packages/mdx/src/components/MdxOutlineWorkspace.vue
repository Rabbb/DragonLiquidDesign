<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { SplitterGroup, SplitterPanel, SplitterResizeHandle } from 'reka-ui';
import MdxDialog from './MdxDialog.vue';

defineProps<{ enabled: boolean }>();
const open = defineModel<boolean>('open', { required: true });
const container = ref<HTMLElement>();
const outline = ref<InstanceType<typeof SplitterPanel>>();
const docked = ref(true);
const dockedOpen = computed(() => docked.value && open.value);
let lastDockedOpen = open.value;

function fitWorkspace(width: number) {
  if (!width) return;
  const canDock = width >= 620;
  if (docked.value === canDock) return;

  if (canDock) {
    docked.value = true;
    open.value = lastDockedOpen;
    return;
  }

  lastDockedOpen = open.value;
  docked.value = false;
  open.value = false;
}

watch(container, (element, _previous, onCleanup) => {
  if (!element) return;
  fitWorkspace(element.clientWidth);
  const observer = new ResizeObserver(([entry]) => fitWorkspace(entry.contentRect.width));
  observer.observe(element);
  onCleanup(() => observer.disconnect());
}, { flush: 'post' });

watch([outline, dockedOpen], ([panel, expanded]) => {
  if (!panel) return;
  if (expanded) panel.expand();
  else panel.collapse();
}, { flush: 'post' });

function closeOutline() {
  open.value = false;
}

function closeCompactOutline() {
  if (!docked.value) closeOutline();
}

function onCollapse() {
  if (docked.value) closeOutline();
}

defineExpose({ closeCompactOutline });
</script>

<template>
  <div v-if="enabled" ref="container" class="dl-mdx__outline-workspace" :data-docked="docked">
    <SplitterGroup direction="horizontal" :keyboard-resize-by="2" class="dl-mdx__outline-splitter">
      <SplitterPanel :order="0" :min-size="40" class="dl-mdx__workspace">
        <slot />
      </SplitterPanel>
      <SplitterResizeHandle v-show="dockedOpen" class="dl-mdx__split-handle" aria-label="调整大纲宽度">
        <span />
      </SplitterResizeHandle>
      <SplitterPanel
        ref="outline"
        :order="1"
        size-unit="px"
        :default-size="216"
        :min-size="144"
        :max-size="420"
        :collapsed-size="0"
        collapsible
        class="dl-mdx__outline-side"
        @collapse="onCollapse"
      >
        <aside v-show="dockedOpen" class="dl-mdx__outline-pane" aria-label="大纲">
          <div class="dl-mdx__outline-pane-header">
            <strong>大纲</strong>
            <button type="button" class="dl-mdx__document-menu-trigger" aria-label="隐藏大纲" title="隐藏大纲" @click="closeOutline">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" aria-hidden="true">
                <path d="m5 5 6 6m0-6-6 6" />
              </svg>
            </button>
          </div>
          <div class="dl-mdx__outline-pane-list"><slot v-if="docked" name="outline" /></div>
        </aside>
      </SplitterPanel>
    </SplitterGroup>
    <MdxDialog v-if="!docked" v-model:open="open" title="大纲" description="按标题定位正文。">
      <slot name="outline" />
    </MdxDialog>
  </div>
  <div v-else class="dl-mdx__workspace"><slot /></div>
</template>

<script setup lang="ts">
import { SplitterGroup, SplitterPanel, SplitterResizeHandle } from 'reka-ui'
import type { ComponentPublicInstance } from 'vue'
import type { DlSplitterPanel } from './primitive.types'

withDefaults(defineProps<{
  panels: DlSplitterPanel[]
  direction?: 'horizontal' | 'vertical'
  keyboardResizeBy?: number
  autoSaveId?: string
}>(), { direction: 'horizontal', keyboardResizeBy: 10 })
const emit = defineEmits<{ layout: [value: number[]], panelCollapse: [id: string], panelExpand: [id: string] }>()
type PanelHandle = { collapse: () => void, expand: () => void }
const panelHandles = new Map<string, PanelHandle>()
function setHandle(id: string, handle: Element | ComponentPublicInstance | null) {
  if (handle) panelHandles.set(id, handle as unknown as PanelHandle)
  else panelHandles.delete(id)
}
defineExpose({
  collapse: (id: string) => panelHandles.get(id)?.collapse(),
  expand: (id: string) => panelHandles.get(id)?.expand(),
})
</script>

<template>
  <SplitterGroup data-dl data-slot="splitter" :direction="direction" :keyboard-resize-by="keyboardResizeBy" :auto-save-id="autoSaveId" :class="['flex size-full overflow-hidden rounded-[var(--dl-radius-md)] border border-[var(--dl-border)] bg-[var(--dl-surface)]', direction === 'vertical' && 'flex-col']" @layout="emit('layout', $event)">
    <template v-for="(panel, index) in panels" :key="panel.id">
      <SplitterPanel :ref="handle => setHandle(panel.id, handle)" :id="panel.id" :order="index" :default-size="panel.defaultSize" :min-size="panel.minSize" :max-size="panel.maxSize" :collapsible="panel.collapsible" :collapsed-size="panel.collapsedSize"
        @collapse="emit('panelCollapse', panel.id)" @expand="emit('panelExpand', panel.id)" class="min-h-0 min-w-0 overflow-auto">
        <slot :name="`panel-${panel.id}`" :panel="panel"><slot :panel="panel" :index="index" /></slot>
      </SplitterPanel>
      <SplitterResizeHandle v-if="index < panels.length - 1" :class="['group relative grid shrink-0 place-items-center bg-[var(--dl-border)] touch-none outline-none transition hover:bg-[var(--dl-accent)] focus-visible:bg-[var(--dl-accent)] data-[state=drag]:bg-[var(--dl-accent)]', direction === 'horizontal' ? 'w-1 cursor-col-resize' : 'h-1 cursor-row-resize']">
        <span :class="['absolute rounded-full border border-[var(--dl-border-strong)] bg-[var(--dl-surface-strong)] shadow-lg transition group-hover:border-[var(--dl-accent-border)]', direction === 'horizontal' ? 'h-10 w-2' : 'h-2 w-10']" />
      </SplitterResizeHandle>
    </template>
  </SplitterGroup>
</template>

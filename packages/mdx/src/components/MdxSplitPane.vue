<script setup lang="ts">
import { SplitterGroup, SplitterPanel, SplitterResizeHandle } from 'reka-ui'

defineProps<{
  sourceSize: number
  minSize: number
  autoSaveId?: string
}>()

const emit = defineEmits<{ layout: [sizes: number[]] }>()
</script>

<template>
  <SplitterGroup
    data-slot="splitter"
    direction="horizontal"
    :auto-save-id="autoSaveId"
    :keyboard-resize-by="2"
    @layout="emit('layout', $event)"
  >
    <SplitterPanel id="source" :order="0" class="dl-mdx__split-pane" :default-size="sourceSize" :min-size="minSize">
      <slot name="source" />
    </SplitterPanel>
    <SplitterResizeHandle class="dl-mdx__split-handle" aria-label="调整编辑器和预览宽度">
      <span />
    </SplitterResizeHandle>
    <SplitterPanel id="preview" :order="1" class="dl-mdx__split-pane" :default-size="100 - sourceSize" :min-size="minSize">
      <slot name="preview" />
    </SplitterPanel>
  </SplitterGroup>
</template>

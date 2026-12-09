<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ title: string; author?: string }>();

const tile = computed(() => {
  if (!props.title || typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 300;
  const context = canvas.getContext('2d');
  if (!context) return '';

  context.scale(2, 2);
  context.translate(180, 75);
  context.rotate(-Math.atan2(150, 360));
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = '600 14px system-ui, sans-serif';
  context.fillText(props.title, 0, -10, 280);
  if (props.author) {
    context.font = '12px system-ui, sans-serif';
    context.fillText(props.author, 0, 11, 280);
  }
  return `url(${canvas.toDataURL()})`;
});
</script>

<template>
  <div v-if="tile" class="dl-document-watermark" data-slot="document-watermark" aria-hidden="true" :style="{ maskImage: tile }" />
</template>

<style scoped>
.dl-document-watermark {
  position: absolute;
  z-index: 2;
  inset: 0;
  pointer-events: none;
  mask-repeat: repeat;
  mask-size: 360px 150px;
  background: var(--dl-text);
  opacity: 0.09;
}

@media print {
  .dl-document-watermark { display: none; }
}
</style>

<script setup lang="ts">
import DlMdxWidthRuler from './DlMdxWidthRuler.vue';

defineProps<{ enabled: boolean }>();
const width = defineModel<number>({ required: true });
</script>

<template>
  <div v-if="enabled" class="dl-mdx__ruler-layout">
    <DlMdxWidthRuler v-model="width" />
    <slot />
  </div>
  <slot v-else />
</template>

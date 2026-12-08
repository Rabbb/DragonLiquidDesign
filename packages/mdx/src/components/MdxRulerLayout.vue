<script setup lang="ts">
import DlMdxWidthRuler from './DlMdxWidthRuler.vue';
import type { DlMdxRulerMode } from './dl-mdx-view-settings';

defineProps<{ enabled: boolean; visible: boolean; mode: DlMdxRulerMode }>();
const width = defineModel<number>({ required: true });
</script>

<template>
  <div v-if="enabled" class="dl-mdx__ruler-layout" :class="{ 'is-visible': visible }">
    <DlMdxWidthRuler v-if="visible" v-model="width" :mode="mode" />
    <slot />
  </div>
  <slot v-else />
</template>

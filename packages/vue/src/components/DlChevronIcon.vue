<script setup lang="ts">
import { chevronDownPath } from './chevron'

withDefaults(defineProps<{
  direction?: 'down' | 'left' | 'right' | 'up'
}>(), {
  direction: 'down',
})

const rotation = {
  down: undefined,
  left: 'rotate(90 8 8)',
  right: 'rotate(-90 8 8)',
  up: 'rotate(180 8 8)',
}
</script>

<template>
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
    <path :d="chevronDownPath" :transform="rotation[direction]" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
</template>

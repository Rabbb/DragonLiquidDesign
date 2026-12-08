<script setup lang="ts">
import { DialogClose, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui'

defineProps<{
  title: string
  description: string
  fullscreen?: boolean
}>()

const open = defineModel<boolean>('open', { required: true })
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <div class="dl-mdx__dialog-layer">
        <DialogOverlay class="dl-mdx__dialog-overlay" />
        <DialogContent class="dl-mdx__dialog" data-slot="dialog" :data-fullscreen="fullscreen">
          <header class="dl-mdx__dialog-header">
            <div>
              <DialogTitle>{{ title }}</DialogTitle>
              <DialogDescription>{{ description }}</DialogDescription>
            </div>
            <DialogClose type="button" aria-label="关闭">×</DialogClose>
          </header>
          <div class="dl-mdx__dialog-body">
            <slot />
          </div>
        </DialogContent>
      </div>
    </DialogPortal>
  </DialogRoot>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import {
  ContextMenuItem, ContextMenuSeparator, ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger,
  DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger,
} from 'reka-ui';
import type { DlMenuItem } from './primitive.types';

const props = defineProps<{ item: DlMenuItem; kind: 'context' | 'dropdown' }>();
const emit = defineEmits<{ select: [value: string] }>();
const contextParts = {
  root: ContextMenuSub, trigger: ContextMenuSubTrigger, content: ContextMenuSubContent,
  item: ContextMenuItem, separator: ContextMenuSeparator,
};
const dropdownParts = {
  root: DropdownMenuSub, trigger: DropdownMenuSubTrigger, content: DropdownMenuSubContent,
  item: DropdownMenuItem, separator: DropdownMenuSeparator,
};
const parts = computed(() => {
  if (props.kind === 'context') return contextParts;
  return dropdownParts;
});
const rowClass = 'flex min-h-9 cursor-default items-center justify-between gap-4 rounded-xl px-3 outline-none data-[disabled]:opacity-40 data-[highlighted]:bg-[var(--dl-surface-hover)] data-[highlighted]:text-[var(--dl-accent-text)]';
</script>

<template>
  <component :is="parts.root">
    <component :is="parts.trigger" :disabled="item.disabled" :class="rowClass">
      {{ item.label }}
      <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <path d="m6 4 4 4-4 4" />
      </svg>
    </component>
    <component :is="parts.content" data-dl data-slot="menu-submenu" :side-offset="4" class="min-w-36 rounded-[var(--dl-radius-md)] border border-[var(--dl-border-strong)] [background:var(--dl-panel)] p-1.5 text-sm text-[var(--dl-text)] [box-shadow:var(--dl-shadow)] outline-none">
      <template v-for="child in item.children" :key="child.value">
        <component :is="parts.separator" v-if="child.separator" class="my-1 h-px bg-[var(--dl-border)]" />
        <DlMenuBranch v-else-if="child.children?.length" :item="child" :kind="kind" @select="emit('select', $event)" />
        <component :is="parts.item" v-else :disabled="child.disabled" :class="rowClass" @select="emit('select', child.value)">
          {{ child.label }}
        </component>
      </template>
    </component>
  </component>
</template>

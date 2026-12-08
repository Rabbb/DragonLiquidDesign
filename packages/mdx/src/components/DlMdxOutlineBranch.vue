<script setup lang="ts">
import { useId } from 'vue';
import type { DlMdxOutlineNode } from './dl-mdx.outline';

defineProps<{
  node: DlMdxOutlineNode;
  isCollapsed: (id: string) => boolean;
}>();

const emit = defineEmits<{
  select: [id: string];
  toggle: [id: string];
}>();

const childrenId = `dl-mdx-outline-branch-${useId()}`;
</script>

<template>
  <li>
    <div class="dl-mdx-outline__row">
      <button
        v-if="node.children.length"
        type="button"
        class="dl-mdx-outline__disclosure"
        :aria-expanded="!isCollapsed(node.id)"
        :aria-controls="childrenId"
        :aria-label="`切换 ${node.label || node.id} 的子标题`"
        @click="emit('toggle', node.id)"
      >
        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="m6 4 4 4-4 4" />
        </svg>
      </button>
      <button type="button" class="dl-mdx-outline__heading" @click="emit('select', node.id)">
        {{ node.label || node.id }}
      </button>
    </div>
    <ul v-if="node.children.length" v-show="!isCollapsed(node.id)" :id="childrenId">
      <DlMdxOutlineBranch
        v-for="child in node.children"
        :key="child.id"
        :node="child"
        :is-collapsed="isCollapsed"
        @select="emit('select', $event)"
        @toggle="emit('toggle', $event)"
      />
    </ul>
  </li>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue';
import { dlMdxOutlineTree, type DlMdxOutlineItem } from './dl-mdx.outline';
import { useDlMdxFolding } from './useDlMdxFolding';
import DlMdxOutlineBranch from './DlMdxOutlineBranch.vue';

const props = withDefaults(defineProps<{
  items: readonly DlMdxOutlineItem[];
  initiallyCollapsed?: boolean;
  hasCode?: boolean;
}>(), {
  initiallyCollapsed: false,
  hasCode: false,
});

const emit = defineEmits<{
  select: [id: string];
  foldAll: [collapsed: boolean];
}>();

const { isCollapsed, toggle, setAll } = useDlMdxFolding(props.initiallyCollapsed);
const roots = computed(() => dlMdxOutlineTree(props.items));
watch(() => props.initiallyCollapsed, setAll);

function changeAll(collapsed: boolean) {
  setAll(collapsed);
  emit('foldAll', collapsed);
}
</script>

<template>
  <nav class="dl-mdx-outline" aria-label="文档大纲">
    <div v-if="roots.length || hasCode" class="dl-mdx-outline__actions" role="group" aria-label="批量折叠操作">
      <button type="button" @click="changeAll(false)">展开全部</button>
      <button type="button" @click="changeAll(true)">折叠全部</button>
    </div>
    <ul v-if="roots.length">
      <DlMdxOutlineBranch
        v-for="node in roots"
        :key="node.id"
        :node="node"
        :is-collapsed="isCollapsed"
        @select="emit('select', $event)"
        @toggle="toggle"
      />
    </ul>
    <p v-else class="dl-mdx-outline__empty">文档没有标题。</p>
  </nav>
</template>

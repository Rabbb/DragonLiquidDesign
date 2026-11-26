<script setup lang="ts">
import { ref } from 'vue'
import { DlAccordionMenu, DlButton, type DlAccordionMenuItem, type DlAccordionMenuLink } from '@dragon-liquid/vue'
import DocExampleShell from '../components/DocExampleShell.vue'
import { vueSfc } from './exampleCode'

const items: DlAccordionMenuItem[] = [
  { id: 'overview', label: '工作流概览', href: '/patterns', icon: '⌂' },
  { id: 'content', label: '内容工作流', icon: '▤', children: [
    { id: 'library', label: '收藏库', href: '/patterns/library' },
    { id: 'create', label: '创建收藏', href: '/patterns/create' },
  ] },
  { id: 'production', label: '生产工作流', icon: '▦', children: [
    { id: 'editor', label: '编辑工作台', href: '/patterns/editor' },
  ] },
]
const activeId = ref('library')
const expanded = ref<string | null>('content')
const query = ref('')
const collapsed = ref(false)

function select(link: DlAccordionMenuLink) {
  activeId.value = link.id
}

const code = vueSfc({
  imports: ['DlAccordionMenu', 'DlButton', 'type DlAccordionMenuItem', 'type DlAccordionMenuLink'],
  script: `import { ref } from 'vue'

const items: DlAccordionMenuItem[] = ${JSON.stringify(items, null, 2)}
const activeId = ref('library')
const expanded = ref<string | null>('content')
const query = ref('')
const collapsed = ref(false)

function select(link: DlAccordionMenuLink) {
  activeId.value = link.id
}`,
  template: `  <DlButton variant="secondary" @click="collapsed = !collapsed">切换侧栏宽度</DlButton>
  <DlAccordionMenu
    v-model:expanded="expanded"
    v-model:query="query"
    :items="items"
    :active-id="activeId"
    :collapsed="collapsed"
    label="工作区导航"
    managed
    @select="select"
    @expand="collapsed = false"
  />`,
})
</script>

<template>
  <DocExampleShell title="工作区导航" description="展开分组，搜索链接，并在紧凑侧栏打开搜索。" :code="code"
    :tips="['启用 managed 后，由应用在 select 事件中决定如何导航。', 'expand 事件用于请求宿主展开侧栏。']">
    <div class="accordion-menu-demo">
      <DlButton variant="secondary" @click="collapsed = !collapsed">切换侧栏宽度</DlButton>
      <DlAccordionMenu
        v-model:expanded="expanded"
        v-model:query="query"
        :items="items"
        :active-id="activeId"
        :collapsed="collapsed"
        label="工作区导航"
        managed
        @select="select"
        @expand="collapsed = false"
      />
    </div>
  </DocExampleShell>
</template>

<style scoped>
.accordion-menu-demo {
  display: grid;
  gap: 12px;
  justify-items: start;
  width: min(100%, 16rem);
}
</style>

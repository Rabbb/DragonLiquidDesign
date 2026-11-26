<script setup lang="ts">
import { computed, ref } from 'vue'
import { DlChevronIcon, DlCluster, DlCollapsible, DlStack } from '@dragon-liquid/vue'
import DocExampleShell from '../components/DocExampleShell.vue'
import { vueSfc } from './exampleCode'

const directions = [
  { value: 'down', label: '朝下' },
  { value: 'left', label: '朝左' },
  { value: 'right', label: '朝右' },
  { value: 'up', label: '朝上' },
] as const
const open = ref(false)
const direction = computed(() => {
  if (open.value) return 'up'
  return 'down'
})

const code = vueSfc({
  imports: ['DlChevronIcon', 'DlCluster', 'DlCollapsible', 'DlStack'],
  script: `import { computed, ref } from 'vue'

const directions = ${JSON.stringify(directions, null, 2)} as const
const open = ref(false)
const direction = computed(() => {
  if (open.value) return 'up'
  return 'down'
})`,
  template: `  <DlStack gap="md">
    <DlCluster gap="md">
      <DlCluster v-for="item in directions" :key="item.value" gap="xs">
        <DlChevronIcon :direction="item.value" />
        <span>{{ item.label }}</span>
      </DlCluster>
    </DlCluster>

    <DlCollapsible v-model:open="open">
      <template #trigger>
        <span>导入格式</span>
        <DlChevronIcon :direction="direction" />
      </template>
      支持 CSV 和 JSON 文件。
    </DlCollapsible>
  </DlStack>`,
})
</script>

<template>
  <DocExampleShell
    title="方向和展开状态"
    description="展开导入格式，查看箭头如何随面板状态改变。"
    :code="code"
    :tips="['箭头随文字颜色显示。', '仅有图标的按钮需提供可访问名称。']"
  >
    <DlStack gap="md">
      <DlCluster gap="md">
        <DlCluster v-for="item in directions" :key="item.value" gap="xs">
          <DlChevronIcon :direction="item.value" />
          <span>{{ item.label }}</span>
        </DlCluster>
      </DlCluster>

      <DlCollapsible v-model:open="open">
        <template #trigger>
          <span>导入格式</span>
          <DlChevronIcon :direction="direction" />
        </template>
        支持 CSV 和 JSON 文件。
      </DlCollapsible>
    </DlStack>
  </DocExampleShell>
</template>

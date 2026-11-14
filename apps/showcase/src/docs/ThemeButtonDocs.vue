<script setup lang="ts">
import { DlThemeButton } from '@dragon-liquid/vue'
import DocExampleShell from '../components/DocExampleShell.vue'
import { vueSfc } from './exampleCode'
const code = vueSfc({ imports: ['DlThemeButton'], template: '  <DlThemeButton />' })
</script>

<template>
  <DocExampleShell title="主题预览与选择" description="悬停预览，确认后保存。右侧色条展示每套主题的代表配色。" :code="code"
    :tips="['Escape 关闭并恢复原主题。', '传入 resetKey 可在路由变化时清除预览。']">
    <DlThemeButton />
  </DocExampleShell>
</template>

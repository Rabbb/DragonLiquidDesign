<script setup lang="ts">
import { computed, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from 'vue'
import DlDropdownMenu from './DlDropdownMenu.vue'
import DlIconButton from './DlIconButton.vue'
import { dlThemePresets, useDlTheme, type DlThemeDefinition } from '../theme'
import type { DlSize } from '../types'

const props = withDefaults(defineProps<{
  size?: DlSize
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  align?: 'start' | 'center' | 'end'
  labels?: Record<string, string>
  resetKey?: string | number
}>(), { size: 'sm', variant: 'ghost', align: 'end', labels: () => ({}) })
const emit = defineEmits<{ select: [value: string] }>()
const theme = useDlTheme()
const open = ref(false)
const hoverValue = ref<string | null>(null)
const selected = computed(() => theme.themeOverride.value ??
  (theme.resolvedMode.value === 'light' ? theme.lightTheme.value : theme.darkTheme.value))
const selectedLabel = computed(() => props.labels[selected.value] ??
  theme.themes.value.find(item => item.name === selected.value)?.label ?? selected.value)

function colors(definition: DlThemeDefinition): readonly string[] {
  const visited = new Set<string>()
  let current: DlThemeDefinition | undefined = definition
  while (current && !visited.has(current.name)) {
    visited.add(current.name)
    if (current.previewColors?.length) return current.previewColors
    current = theme.themes.value.find(item => item.name === current?.base)
  }
  return dlThemePresets.find(item => item.name === (definition.colorScheme === 'dark' ? 'black' : 'white'))!.previewColors!
}
const items = computed(() => theme.themes.value.map(item => ({
  value: item.name, label: props.labels[item.name] ?? item.label ?? item.name,
})))
const palettes = computed(() => Object.fromEntries(theme.themes.value.map(item => [item.name, colors(item)])))

function clearPreview() {
  // 只清理本按钮拥有的预览，避免多个按钮卸载时撤销其他按钮的预览。
  if (hoverValue.value && theme.previewTheme.value === hoverValue.value) theme.setPreviewTheme(null)
  hoverValue.value = null
}
function close() { clearPreview(); open.value = false }
function select(value: string) {
  theme.setTheme(value)
  close()
  emit('select', value)
}
watch(hoverValue, (value, previous) => {
  if (value) theme.setPreviewTheme(value)
  else if (previous && theme.previewTheme.value === previous) theme.setPreviewTheme(null)
}, { flush: 'sync' })
watch(open, value => { if (!value) clearPreview() })
watch(() => props.resetKey, close)
function hidden() { if (document.hidden) close() }
onMounted(() => {
  window.addEventListener('blur', close)
  document.addEventListener('visibilitychange', hidden)
})
onDeactivated(close)
onBeforeUnmount(() => {
  close()
  window.removeEventListener('blur', close)
  document.removeEventListener('visibilitychange', hidden)
})
</script>

<template>
  <DlDropdownMenu v-model:open="open" v-model:hover-value="hoverValue" :items="items"
    label="主题" :align="align" @select="select">
    <template #trigger>
      <DlIconButton data-slot="theme-button" :label="`切换主题，当前 ${selectedLabel}`" :size="size" :variant="variant">
        <span aria-hidden="true">◐</span>
      </DlIconButton>
    </template>
    <template #item="{ item }">
      <span class="dl-theme-button__item">
        <span class="dl-theme-button__label">{{ item.label }}</span>
        <span class="dl-theme-button__palette" aria-hidden="true">
          <span v-for="(color, index) in palettes[item.value]" :key="index" :style="{ backgroundColor: color }" />
        </span>
        <span class="dl-theme-button__selected" :aria-label="item.value === selected ? '已选主题' : undefined">{{ item.value === selected ? '✓' : '' }}</span>
      </span>
    </template>
  </DlDropdownMenu>
</template>

<style>
[data-slot='dropdown-menu']:has(.dl-theme-button__item) { max-height: var(--reka-dropdown-menu-content-available-height, 70vh); overflow-y: auto; max-width: calc(100vw - 24px); }
.dl-theme-button__item { display: grid; width: 100%; min-width: 0; grid-template-columns: minmax(0, 1fr) 72px 16px; align-items: center; gap: 10px; }
.dl-theme-button__label { overflow-wrap: anywhere; min-width: 0; }
.dl-theme-button__palette { display: flex; width: 72px; height: 20px; overflow: hidden; border-radius: 3px; outline: 1px solid var(--dl-border-strong); }
.dl-theme-button__palette > span { flex: 1; min-width: 0; }
.dl-theme-button__selected { width: 16px; text-align: center; }
</style>

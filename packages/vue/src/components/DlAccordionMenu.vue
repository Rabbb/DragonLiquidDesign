<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import DlChevronIcon from './DlChevronIcon.vue'
import DlDropdownMenu from './DlDropdownMenu.vue'
import type { DlAccordionMenuGroup, DlAccordionMenuItem, DlAccordionMenuLink } from './accordion-menu.types'

const props = withDefaults(defineProps<{
  items: readonly DlAccordionMenuItem[]
  activeId?: string
  collapsed?: boolean
  managed?: boolean
  label?: string
  searchLabel?: string
  searchPlaceholder?: string
  expandSearchLabel?: string
  clearSearchLabel?: string
  emptyText?: string
}>(), {
  collapsed: false,
  managed: false,
  label: '主导航',
  searchLabel: '搜索菜单',
  searchPlaceholder: '搜索菜单…',
  expandSearchLabel: '展开菜单搜索',
  clearSearchLabel: '清空菜单搜索',
  emptyText: '没有匹配的菜单',
})
const expanded = defineModel<string | null>('expanded', { default: null })
const query = defineModel<string>('query', { default: '' })
const emit = defineEmits<{ select: [item: DlAccordionMenuLink]; expand: [] }>()
const instanceId = useId()
const searchInput = ref<HTMLInputElement>()
let focusAfterExpand = false

const searchText = computed(() => {
  if (props.collapsed) return ''
  const text = query.value.trim()
  return text.toLowerCase()
})
const searching = computed(() => searchText.value.length > 0)
const visibleItems = computed(() => {
  const text = searchText.value
  const visible: DlAccordionMenuItem[] = []
  for (const item of props.items) {
    if (item.children?.length === 0) continue
    const label = item.label.toLowerCase()
    if (label.includes(text)) {
      visible.push(item)
      continue
    }
    if (!item.children) continue

    const children = item.children.filter(child => {
      const childLabel = child.label.toLowerCase()
      return childLabel.includes(text)
    })
    if (children.length) visible.push({ ...item, children })
  }
  return visible
})

function isExpanded(id: string) {
  if (searching.value) return true
  return expanded.value === id
}

function toggleGroup(id: string) {
  if (expanded.value === id) {
    expanded.value = null
    return
  }
  expanded.value = id
}

function panelId(id: string) {
  const encodedId = encodeURIComponent(id)
  return `${instanceId}-accordion-menu-${encodedId}`
}

function itemIcon(item: DlAccordionMenuItem) {
  if (item.icon) return item.icon
  const [initial] = item.label
  return initial
}

function currentPage(item: DlAccordionMenuLink) {
  if (item.id === props.activeId) return 'page'
}

function groupIsActive(group: DlAccordionMenuGroup) {
  return group.children.some(child => child.id === props.activeId)
}

function dropdownItems(group: DlAccordionMenuGroup) {
  return group.children.map(child => ({ value: child.id, label: child.label }))
}

function selectLink(event: MouseEvent, item: DlAccordionMenuLink) {
  if (event.defaultPrevented || event.button !== 0) return
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  if (props.managed) event.preventDefault()
  emit('select', item)
}

function openLink(item: DlAccordionMenuLink) {
  emit('select', item)
  if (!props.managed) window.location.assign(item.href)
}

function selectDropdown(group: DlAccordionMenuGroup, id: string) {
  const item = group.children.find(child => child.id === id)
  if (item) openLink(item)
}

function selectFirstResult() {
  const first = visibleItems.value[0]
  if (!first) return
  if (!first.children) {
    openLink(first)
    return
  }
  const child = first.children[0]
  if (child) openLink(child)
}

function expandSearch() {
  focusAfterExpand = true
  emit('expand')
}

function clearSearch() {
  query.value = ''
  searchInput.value?.focus()
}

watch(() => props.collapsed, collapsed => {
  if (collapsed || !focusAfterExpand) return
  focusAfterExpand = false
  searchInput.value?.focus()
}, { flush: 'post' })
</script>

<template>
  <div data-dl data-slot="accordion-menu" :data-collapsed="collapsed || undefined" class="dl-accordion-menu">
    <button v-if="collapsed" type="button" data-slot="accordion-menu-expand-search" class="dl-accordion-menu__control dl-accordion-menu__search-trigger"
            :aria-label="expandSearchLabel" :title="expandSearchLabel" @click="expandSearch">
      <span aria-hidden="true">⌕</span>
    </button>
    <form v-else data-slot="accordion-menu-search" class="dl-accordion-menu__search" role="search" @submit.prevent="selectFirstResult">
      <input ref="searchInput" v-model="query" type="search" :aria-label="searchLabel" :placeholder="searchPlaceholder" />
      <button v-if="query" type="button" class="dl-accordion-menu__control" :aria-label="clearSearchLabel" @click="clearSearch">
        <span aria-hidden="true">×</span>
      </button>
    </form>
    <nav :aria-label="label">
      <template v-for="item in visibleItems" :key="item.id">
        <a v-if="!item.children" data-slot="accordion-menu-link" class="dl-accordion-menu__control dl-accordion-menu__row"
           :href="item.href" :aria-current="currentPage(item)" :aria-label="item.label" :title="item.label" @click="selectLink($event, item)">
          <span v-if="item.icon || collapsed" aria-hidden="true">{{ itemIcon(item) }}</span>
          <span v-if="!collapsed">{{ item.label }}</span>
        </a>
        <DlDropdownMenu v-else-if="collapsed" :label="item.label" :items="dropdownItems(item)" @select="selectDropdown(item, $event)">
          <template #trigger>
            <button type="button" data-slot="accordion-menu-group-dropdown" class="dl-accordion-menu__control dl-accordion-menu__row dl-accordion-menu__group"
                    :data-active="groupIsActive(item) || undefined" :aria-label="item.label" :title="item.label">
              <span aria-hidden="true">{{ itemIcon(item) }}</span>
            </button>
          </template>
        </DlDropdownMenu>
        <section v-else data-slot="accordion-menu-group" class="dl-accordion-menu__group">
          <button type="button" data-slot="accordion-menu-group-toggle" class="dl-accordion-menu__control dl-accordion-menu__row dl-accordion-menu__title"
                  :aria-expanded="isExpanded(item.id)" :aria-controls="panelId(item.id)" :disabled="searching" @click="toggleGroup(item.id)">
            <span v-if="item.icon" aria-hidden="true">{{ item.icon }}</span>
            <span>{{ item.label }}</span>
            <DlChevronIcon class="dl-accordion-menu__chevron" />
          </button>
          <div v-show="isExpanded(item.id)" :id="panelId(item.id)" data-slot="accordion-menu-group-panel" class="dl-accordion-menu__panel">
            <a v-for="child in item.children" :key="child.id" data-slot="accordion-menu-link" class="dl-accordion-menu__control dl-accordion-menu__row"
               :href="child.href" :aria-current="currentPage(child)" @click="selectLink($event, child)">{{ child.label }}</a>
          </div>
        </section>
      </template>
      <p v-if="!visibleItems.length" data-slot="accordion-menu-empty" class="dl-accordion-menu__empty">{{ emptyText }}</p>
    </nav>
  </div>
</template>

<style scoped>
.dl-accordion-menu {
  min-width: 0;
  color: var(--dl-text);
}
.dl-accordion-menu__control {
  border: 0;
  border-radius: var(--dl-radius-sm);
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.dl-accordion-menu__control:not(:disabled):hover {
  background: var(--dl-surface-hover);
}
.dl-accordion-menu__control:focus-visible,
.dl-accordion-menu__search:focus-within {
  outline: 2px solid var(--dl-accent);
  outline-offset: -2px;
}
.dl-accordion-menu__search {
  display: flex;
  align-items: center;
  margin-block-end: 14px;
  padding: 4px 6px;
  border: 1px solid var(--dl-border);
  border-radius: var(--dl-radius-sm);
  background: var(--dl-surface);
}
.dl-accordion-menu__search input {
  width: 100%;
  min-width: 0;
  padding: 5px;
  border: 0;
  outline: 0;
  background: transparent;
  color: inherit;
  font-size: .75rem;
}
.dl-accordion-menu__search input::-webkit-search-cancel-button { -webkit-appearance: none; }
.dl-accordion-menu__search input::placeholder { color: var(--dl-text-muted); }
.dl-accordion-menu__search button { padding-inline: 5px; }
.dl-accordion-menu__search-trigger {
  width: 100%;
  min-height: 32px;
  margin-block-end: 10px;
  font-size: 1.3rem;
}
.dl-accordion-menu__row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 38px;
  padding: 8px 12px;
  font-size: .8125rem;
  text-align: start;
  text-decoration: none;
}
.dl-accordion-menu__row[aria-current='page'],
.dl-accordion-menu__row[data-active='true'] {
  background: var(--dl-accent-surface);
  color: var(--dl-accent-text);
  font-weight: 600;
}
.dl-accordion-menu__group { margin-block-start: 5px; }
.dl-accordion-menu__title { font-weight: 600; }
.dl-accordion-menu__title:disabled { cursor: default; }
.dl-accordion-menu__chevron { flex-shrink: 0; margin-inline-start: auto; }
.dl-accordion-menu__title[aria-expanded='false'] .dl-accordion-menu__chevron { transform: rotate(-90deg); }
.dl-accordion-menu__panel {
  margin: 3px 0 10px;
  margin-inline-start: 19px;
  padding-inline-start: 8px;
  border-inline-start: 1px solid var(--dl-border);
}
.dl-accordion-menu__panel .dl-accordion-menu__row { min-height: 35px; }
.dl-accordion-menu[data-collapsed='true'] .dl-accordion-menu__row {
  justify-content: center;
  padding-inline: 5px;
  font-size: 1.2rem;
}
.dl-accordion-menu__empty {
  padding: 8px 12px;
  color: var(--dl-text-muted);
  font-size: .8125rem;
}
</style>

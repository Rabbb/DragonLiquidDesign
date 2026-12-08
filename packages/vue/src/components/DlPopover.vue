<script setup lang="ts">
import { computed } from 'vue'
import { PopoverAnchor, PopoverArrow, PopoverClose, PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from 'reka-ui'
import { useDlPopoverLayer } from '../composables/useDlLayer'
import { DlOverlaySide, type DlOverlayBaseSide, type DlPopoverTone } from '../types'
import { popoverStyles, resolveDlOverlayPlacement } from './overlay.styles'

const props = withDefaults(defineProps<{
  open?: boolean
  side?: DlOverlaySide | DlOverlayBaseSide
  align?: 'start' | 'center' | 'end'
  modal?: boolean
  title?: string
  tone?: DlPopoverTone
  closeLabel?: string
  arrow?: boolean
  sideOffset?: number
  contentClass?: string
  manualTrigger?: boolean
  portalTo?: string | HTMLElement
  zIndex?: number
}>(), {
  open: undefined,
  side: DlOverlaySide.Bottom,
  align: 'center',
  modal: false,
  title: undefined,
  tone: 'default',
  closeLabel: '关闭',
  arrow: true,
  sideOffset: undefined,
  contentClass: undefined,
  manualTrigger: false,
  zIndex: undefined,
})
const emit = defineEmits<{ 'update:open': [value: boolean] }>()
const contentZIndex = useDlPopoverLayer(() => props.zIndex)
const resolvedSideOffset = computed(() => props.sideOffset ?? (props.arrow ? 6 : 0))
const resolvedPlacement = computed(() => resolveDlOverlayPlacement(props.side, props.align))
</script>

<template>
  <PopoverRoot :open="open" :modal="modal" @update:open="emit('update:open', $event)">
    <PopoverAnchor v-if="manualTrigger" as-child>
      <slot name="trigger" />
    </PopoverAnchor>
    <PopoverTrigger v-else as-child>
      <slot name="trigger">
        <button type="button" class="rounded-xl border border-[var(--dl-border)] bg-[var(--dl-surface)] px-3 py-2 text-sm text-[var(--dl-text)]">打开</button>
      </slot>
    </PopoverTrigger>
    <PopoverPortal :to="portalTo">
      <PopoverContent
        data-dl
        data-slot="popover-content"
        data-dl-layer="popover"
        :data-arrow="arrow ? 'visible' : 'hidden'"
        :data-side-offset="resolvedSideOffset"
        :side="resolvedPlacement[0]"
        :align="resolvedPlacement[1]"
        :side-offset="resolvedSideOffset"
        :style="{ zIndex: contentZIndex }"
        :class="[popoverStyles({ tone }), contentClass]"
      >
        <div v-if="title || $slots.title" class="dl-popover__header">
          <h3 class="dl-popover__title"><slot name="title">{{ title }}</slot></h3>
          <PopoverClose class="dl-popover__close" :aria-label="closeLabel">×</PopoverClose>
        </div>
        <div class="dl-popover__body"><slot /></div>
        <PopoverArrow v-if="arrow" as-child>
          <span class="dl-popover__arrow" aria-hidden="true" />
        </PopoverArrow>
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>

<style>
.dl-popover {
  position: relative;
  display: grid;
  gap: 16px;
  width: min(22rem, calc(100vw - 2rem));
  padding: 16px;
  isolation: isolate;
  border: 1px solid var(--dl-overlay-outline, var(--dl-border-strong));
  border-radius: var(--dl-radius-md);
  background: var(--dl-surface-solid);
  color: var(--dl-text);
  box-shadow: var(--dl-shadow);
  outline: none;
}
.dl-popover__header { position: relative; z-index: 2; display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; }
.dl-popover__title { margin: 0; color: var(--dl-text); font-size: 0.98rem; font-weight: 800; line-height: 1.38; }
.dl-popover__body { position: relative; z-index: 2; min-width: 0; font-size: 0.84rem; line-height: 1.65; }
.dl-popover__close { flex: 0 0 auto; display: grid; place-items: center; width: 30px; height: 30px; padding: 0; border: 1px solid var(--dl-border); border-radius: 13px; background: var(--dl-surface); color: var(--dl-text-faint); cursor: pointer; outline: none; transition: 0.18s ease; }
.dl-popover__close:hover { transform: translateY(-1px); background: var(--dl-surface-hover); color: var(--dl-text); }
.dl-popover__close:focus-visible, .dl-popover:focus-visible { box-shadow: var(--dl-focus); }
.dl-popover__arrow { position: relative; z-index: -1; display: block; box-sizing: border-box; width: 9px; height: 9px; border: 1px solid var(--dl-overlay-outline, var(--dl-border-strong)); background: var(--dl-surface-solid); transform: translateY(-4.5px) rotate(45deg); }
.dl-popover__arrow { filter: drop-shadow(0 8px 12px rgba(0, 0, 0, 0.2)); }
.dl-popover[data-state='open'] { animation: dl-popover-in 190ms cubic-bezier(0.16, 1, 0.3, 1); }
.dl-popover[data-state='closed'] { animation: dl-popover-out 140ms ease-in; }
@keyframes dl-popover-in { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: scale(1); } }
@keyframes dl-popover-out { from { opacity: 1; } to { opacity: 0; transform: scale(0.97); } }
</style>

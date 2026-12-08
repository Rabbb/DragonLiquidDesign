<script setup lang="ts">
import { computed } from 'vue'
import { TooltipArrow, TooltipContent, TooltipPortal, TooltipProvider, TooltipRoot, TooltipTrigger } from 'reka-ui'
import { useDlTooltipLayer } from '../composables/useDlLayer'
import { DlOverlaySide, type DlOverlayBaseSide, type DlTone } from '../types'
import { resolveDlOverlayPlacement, tooltipStyles } from './overlay.styles'

const props = withDefaults(defineProps<{
  open?: boolean
  text?: string
  title?: string
  tone?: DlTone
  side?: DlOverlaySide | DlOverlayBaseSide
  align?: 'start' | 'center' | 'end'
  arrow?: boolean
  arrowPadding?: number
  sideOffset?: number
  delayDuration?: number
  skipDelayDuration?: number
  disabled?: boolean
  maxWidth?: number | string
  zIndex?: number
}>(), {
  open: undefined,
  text: '',
  title: undefined,
  tone: 'default',
  side: DlOverlaySide.Top,
  align: 'center',
  arrow: true,
  arrowPadding: 8,
  sideOffset: undefined,
  delayDuration: 350,
  skipDelayDuration: 300,
  disabled: false,
  maxWidth: 280,
  zIndex: undefined,
})
const emit = defineEmits<{ 'update:open': [value: boolean] }>()
const contentZIndex = useDlTooltipLayer(() => props.zIndex)
const tooltipText = computed(() => props.text)
const resolvedMaxWidth = computed(() => typeof props.maxWidth === 'number' ? `${props.maxWidth}px` : props.maxWidth)
const resolvedSideOffset = computed(() => props.sideOffset ?? (props.arrow ? 4 : 0))
const resolvedPlacement = computed(() => resolveDlOverlayPlacement(props.side, props.align))
</script>

<template>
  <TooltipProvider :delay-duration="delayDuration" :skip-delay-duration="skipDelayDuration">
    <TooltipRoot :open="open" :disabled="disabled" @update:open="emit('update:open', $event)">
      <TooltipTrigger as-child><slot /></TooltipTrigger>
      <TooltipPortal>
        <TooltipContent
          data-dl
          data-slot="tooltip-content"
          data-dl-layer="tooltip"
          :data-arrow="arrow ? 'visible' : 'hidden'"
          :data-arrow-padding="arrowPadding"
          :data-side-offset="resolvedSideOffset"
          :side="resolvedPlacement[0]"
          :align="resolvedPlacement[1]"
          :arrow-padding="arrowPadding"
          :side-offset="resolvedSideOffset"
          :style="{ zIndex: contentZIndex, maxWidth: resolvedMaxWidth }"
          :class="tooltipStyles({ tone })"
        >
          <span class="dl-tooltip__body">
            <strong v-if="title || $slots.title" class="dl-tooltip__title"><slot name="title">{{ title }}</slot></strong>
            <span class="dl-tooltip__content"><slot name="content">{{ tooltipText }}</slot></span>
          </span>
          <TooltipArrow v-if="arrow" class="dl-tooltip__arrow" />
        </TooltipContent>
      </TooltipPortal>
    </TooltipRoot>
  </TooltipProvider>
</template>

<style>
.dl-tooltip {
  position: relative;
  display: inline-flex;
  width: max-content;
  max-width: min(280px, 70vw);
  overflow-wrap: anywhere;
  padding: 8px 12px;
  border: 1px solid var(--dl-overlay-outline, var(--dl-border-strong));
  border-radius: var(--dl-radius-sm);
  background: var(--dl-surface-solid);
  color: var(--dl-text);
  box-shadow: var(--dl-shadow);
}
.dl-tooltip__body { position: relative; z-index: 2; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.dl-tooltip__title { color: inherit; font-size: 0.78rem; font-weight: 700; line-height: 1.3; }
.dl-tooltip__content { font-size: 0.82rem; line-height: 1.45; }
.dl-tooltip__arrow { fill: var(--dl-surface-solid); stroke: var(--dl-overlay-outline, var(--dl-border-strong)); }
.dl-tooltip:is([data-align='start'], [data-align='end']) > span:has(> .dl-tooltip__arrow) { visibility: visible !important; }
.dl-tooltip[data-state='delayed-open'], .dl-tooltip[data-state='instant-open'] { animation: dl-tooltip-in 160ms ease-out; }
.dl-tooltip[data-state='closed'] { animation: dl-tooltip-out 120ms ease-in; }
@keyframes dl-tooltip-in { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: scale(1); } }
@keyframes dl-tooltip-out { from { opacity: 1; } to { opacity: 0; transform: scale(0.97); } }
</style>

<script setup lang="ts">
import { HoverCardArrow, HoverCardContent, HoverCardPortal, HoverCardRoot, HoverCardTrigger } from 'reka-ui'
import { useDlPopoverLayer } from '../composables/useDlLayer'

const props = withDefaults(defineProps<{
  open?: boolean
  openDelay?: number
  closeDelay?: number
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
  zIndex?: number
}>(), { open: undefined, openDelay: 500, closeDelay: 250, side: 'bottom', align: 'center', zIndex: undefined })
const emit = defineEmits<{ 'update:open': [value: boolean] }>()
const layer = useDlPopoverLayer(() => props.zIndex)
</script>

<template>
  <HoverCardRoot :open="open" :open-delay="openDelay" :close-delay="closeDelay" @update:open="emit('update:open', $event)">
    <HoverCardTrigger as-child><slot name="trigger" /></HoverCardTrigger>
    <HoverCardPortal>
      <HoverCardContent
        data-dl
        data-slot="hover-card"
        data-dl-layer="popover"
        :side="side"
        :align="align"
        :side-offset="12"
        :style="{ zIndex: layer }"
        class="dl-hover-card"
      >
        <div class="dl-hover-card__body"><slot /></div>
        <HoverCardArrow class="dl-hover-card__arrow" />
      </HoverCardContent>
    </HoverCardPortal>
  </HoverCardRoot>
</template>

<style>
.dl-hover-card {
  position: relative;
  display: grid;
  width: min(22rem, calc(100vw - 2rem));
  padding: 17px;
  border: 1px solid var(--dl-border-strong);
  border-radius: var(--dl-radius-md);
  background: var(--dl-surface-solid);
  color: var(--dl-text);
  box-shadow: var(--dl-shadow);
  outline: none;
}
.dl-hover-card__body {
  position: relative;
  z-index: 2;
  display: grid;
  gap: 9px;
  min-width: 0;
  font-size: 0.86rem;
  line-height: 1.65;
}

.dl-hover-card__body > :first-child { color: var(--dl-text); }
.dl-hover-card__body p { margin: 0; }

.dl-hover-card__arrow { fill: var(--dl-surface-solid); stroke: var(--dl-border-strong); }
.dl-hover-card:focus-visible { box-shadow: var(--dl-focus); }

.dl-hover-card[data-state='open'] { animation: dl-hover-card-in 190ms cubic-bezier(0.16, 1, 0.3, 1); }
.dl-hover-card[data-state='closed'] { animation: dl-hover-card-out 140ms ease-in; }

@keyframes dl-hover-card-in {
  from { opacity: 0; transform: scale(0.96); }
  to { opacity: 1; transform: scale(1); }
}

@keyframes dl-hover-card-out {
  from { opacity: 1; transform: scale(1); }
  to { opacity: 0; transform: scale(0.97); }
}

@media (max-width: 640px) {
  .dl-hover-card { width: min(21rem, calc(100vw - 1.5rem)); padding: 15px; border-radius: 20px; }
}
</style>

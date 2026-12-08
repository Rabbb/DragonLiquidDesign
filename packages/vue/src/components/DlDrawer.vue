<script setup lang="ts">
import { computed } from 'vue'
import { DrawerClose, DrawerContent, DrawerDescription, DrawerHandle, DrawerOverlay, DrawerPortal, DrawerRoot, DrawerTitle, DrawerTrigger } from 'reka-ui'
import { useDlModalLayer } from '../composables/useDlLayer'
import type { DlSize, DlTone } from '../types'
import { drawerStyles } from './overlay.styles'

const props = withDefaults(defineProps<{
  open?: boolean
  title: string
  description?: string
  placement?: 'bottom' | 'top' | 'left' | 'right'
  size?: DlSize
  tone?: DlTone
  modal?: boolean | 'trap-focus'
  closable?: boolean
  zIndex?: number
}>(), {
  open: false,
  description: undefined,
  placement: 'bottom',
  size: 'sm',
  tone: 'default',
  modal: true,
  closable: true,
  zIndex: undefined,
})

const emit = defineEmits<{ 'update:open': [value: boolean] }>()
const swipeDirection = computed(() => ({ bottom: 'down', top: 'up', left: 'left', right: 'right' } as const)[props.placement])
const { overlayZIndex, contentZIndex } = useDlModalLayer(() => props.zIndex)
</script>

<template>
  <DrawerRoot :open="open" :modal="modal" :swipe-direction="swipeDirection" @update:open="emit('update:open', $event)">
    <DrawerTrigger v-if="$slots.trigger" as-child><slot name="trigger" /></DrawerTrigger>
    <DrawerPortal>
      <DrawerOverlay
        data-dl
        data-dl-layer="overlay"
        :style="{ zIndex: overlayZIndex }"
        class="dl-drawer-overlay"
      />
      <DrawerContent
        data-dl
        data-slot="drawer"
        data-dl-layer="modal"
        data-guide-surface="drawer"
        :style="{ zIndex: contentZIndex }"
        :class="drawerStyles({ placement, size, tone })"
      >
        <DrawerHandle v-if="placement === 'bottom' || placement === 'top'" class="dl-drawer__handle" />

        <header class="dl-drawer__header">
          <div class="dl-drawer__header-main">
            <div class="dl-drawer__title-row">
              <div class="dl-drawer__meta">
                <DrawerTitle class="dl-drawer__title">{{ title }}</DrawerTitle>
                <DrawerDescription v-if="description" class="dl-drawer__description">{{ description }}</DrawerDescription>
              </div>
            </div>
          </div>
          <DrawerClose v-if="closable" data-guide-closes="drawer" class="dl-drawer__close" aria-label="关闭">×</DrawerClose>
        </header>

        <div class="dl-drawer__body"><slot /></div>
        <footer v-if="$slots.footer" class="dl-drawer__footer"><slot name="footer" /></footer>
      </DrawerContent>
    </DrawerPortal>
  </DrawerRoot>
</template>

<style>
.dl-drawer-overlay { position: fixed; inset: 0; cursor: pointer; background: var(--dl-scrim); }
.dl-drawer {
  --dl-drawer-padding-x: 22px;
  --dl-drawer-padding-bottom: 20px;
  position: fixed;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 18px;
  padding: 24px var(--dl-drawer-padding-x) var(--dl-drawer-padding-bottom);
  overflow: hidden;
  isolation: isolate;
  border: 1px solid var(--dl-overlay-outline, var(--dl-border-strong));
  background: var(--dl-panel-background, var(--dl-surface-solid));
  box-shadow: var(--dl-shadow);
  color: var(--dl-text);
  outline: none;
}
.dl-drawer--right, .dl-drawer--left { inset-block: 0; width: min(100vw, 420px); max-width: 100%; }
.dl-drawer--right { right: 0; border-radius: 28px 0 0 28px; }
.dl-drawer--left { left: 0; border-radius: 0 28px 28px 0; }
.dl-drawer--bottom, .dl-drawer--top { left: 50%; width: min(calc(100vw - 24px), 720px); max-width: 100%; max-height: min(82vh, 760px); translate: -50% 0; }
.dl-drawer--bottom { bottom: 0; border-bottom: 0; border-radius: 30px 30px 0 0; }
.dl-drawer--top { top: 0; border-top: 0; border-radius: 0 0 30px 30px; }
.dl-drawer--md.dl-drawer--right, .dl-drawer--md.dl-drawer--left { width: min(100vw, 560px); }
.dl-drawer--lg.dl-drawer--right, .dl-drawer--lg.dl-drawer--left { width: min(100vw, 720px); }
.dl-drawer--md.dl-drawer--bottom, .dl-drawer--md.dl-drawer--top { width: min(calc(100vw - 24px), 920px); }
.dl-drawer--lg.dl-drawer--bottom, .dl-drawer--lg.dl-drawer--top { width: min(calc(100vw - 24px), 1120px); }
.dl-drawer__handle { position: absolute; top: 10px; left: 50%; z-index: 2; width: 56px; height: 6px; border-radius: 999px; translate: -50% 0; background: var(--dl-border-strong); opacity: 0.94; }
.dl-drawer--top .dl-drawer__handle { top: auto; bottom: 10px; }
.dl-drawer__header, .dl-drawer__body, .dl-drawer__footer { position: relative; z-index: 1; }
.dl-drawer__header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.dl-drawer__header-main { display: grid; flex: 1; min-width: 0; }
.dl-drawer__title-row { display: flex; align-items: flex-start; gap: 14px; min-width: 0; }
.dl-drawer__meta { display: grid; flex: 1; gap: 10px; min-width: 0; }
.dl-drawer__title { margin: 0; color: var(--dl-text); font-size: 1.18rem; font-weight: 900; line-height: 1.2; }
.dl-drawer__description { margin: 0; color: var(--dl-text-muted); font-size: 0.95rem; line-height: 1.68; }
.dl-drawer__body { display: grid; gap: 14px; min-height: 0; padding: 2px 2px 0; overflow: auto; overscroll-behavior: contain; }
.dl-drawer__footer { display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap; margin: 4px calc(-1 * var(--dl-drawer-padding-x)) calc(-1 * var(--dl-drawer-padding-bottom)); padding: 14px var(--dl-drawer-padding-x) var(--dl-drawer-padding-bottom); border-top: 1px solid var(--dl-border); background: var(--dl-surface); }
.dl-drawer__close { flex: 0 0 auto; display: grid; place-items: center; width: 40px; height: 40px; padding: 0; border: 1px solid var(--dl-border); border-radius: 20px; background: var(--dl-surface); box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06); color: var(--dl-text-muted); cursor: pointer; outline: none; transition: 0.18s ease; }
.dl-drawer__close:hover { transform: translateY(-1px) scale(1.02); border-color: var(--dl-border-strong); background: var(--dl-surface-hover); color: var(--dl-text); }
.dl-drawer__close:focus-visible, .dl-drawer:focus-visible { box-shadow: var(--dl-focus); }
.dl-drawer-overlay[data-state='open'] { animation: dl-drawer-fade-in 180ms ease-out; }
.dl-drawer-overlay[data-state='closed'] { animation: dl-drawer-fade-out 160ms ease-in; }
@keyframes dl-drawer-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes dl-drawer-fade-out { from { opacity: 1; } to { opacity: 0; } }
@media (max-width: 720px) {
  .dl-drawer { --dl-drawer-padding-x: 18px; --dl-drawer-padding-bottom: 18px; }
  .dl-drawer--right, .dl-drawer--left { width: 100%; padding-top: 20px; }
  .dl-drawer--bottom, .dl-drawer--top, .dl-drawer--sm.dl-drawer--bottom, .dl-drawer--md.dl-drawer--bottom, .dl-drawer--lg.dl-drawer--bottom, .dl-drawer--sm.dl-drawer--top, .dl-drawer--md.dl-drawer--top, .dl-drawer--lg.dl-drawer--top { left: 0; width: 100%; max-height: min(82vh, 760px); padding-top: 24px; translate: none; }
  .dl-drawer__close { width: 42px; height: 42px; }
}
@media (max-height: 520px) and (orientation: landscape) {
  .dl-drawer { --dl-drawer-padding-x: 12px; --dl-drawer-padding-bottom: 12px; }
  .dl-drawer--bottom, .dl-drawer--top { left: 0; width: 100%; height: 100dvh; max-height: 100dvh; padding-top: 12px; translate: none; border-radius: 0; }
  .dl-drawer--right, .dl-drawer--left { padding-top: 12px; }
  .dl-drawer__header { align-items: center; gap: 10px; }
  .dl-drawer__title-row { gap: 0; }
  .dl-drawer__meta { gap: 4px; }
  .dl-drawer__title { font-size: 1rem; }
  .dl-drawer__description { max-height: 2.6em; overflow: hidden; font-size: 0.78rem; line-height: 1.3; }
  .dl-drawer__close { width: 34px; height: 34px; border-radius: 16px; }
}
</style>

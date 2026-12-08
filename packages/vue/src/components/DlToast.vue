<script setup lang="ts">
import { computed } from 'vue'
import { ToastAction, ToastClose, ToastDescription, ToastPortal, ToastProvider, ToastRoot, ToastTitle, ToastViewport } from 'reka-ui'
import type { DlSize, DlTone } from '../types'
import { toastStyles } from './overlay.styles'

const props = withDefaults(defineProps<{
  open?: boolean
  title: string
  description?: string
  duration?: number
  tone?: DlTone
  size?: DlSize
  icon?: string
  closable?: boolean
  actionLabel?: string
  closeLabel?: string
  showProgress?: boolean
  progress?: number
  zIndex?: number
}>(), { open: false, description: undefined, duration: 5000, tone: 'default', size: 'md', icon: undefined, closable: true, actionLabel: undefined, closeLabel: '关闭通知', showProgress: false, progress: 100, zIndex: undefined })
const emit = defineEmits<{ 'update:open': [value: boolean]; action: [] }>()
const iconMap: Record<DlTone, string> = { default: '✦', accent: '✦', success: '✓', warning: '!', danger: '⚠', muted: '•' }
const resolvedIcon = computed(() => props.icon ?? iconMap[props.tone])
const resolvedProgress = computed(() => Math.max(0, Math.min(100, props.progress)))
</script>

<template>
  <ToastProvider label="通知" :duration="duration" swipe-direction="right">
    <ToastRoot data-dl data-slot="toast" :open="open" :duration="duration" :class="toastStyles({ tone, size })" @update:open="emit('update:open', $event)">
      <div class="dl-toast__header">
        <div class="dl-toast__icon" aria-hidden="true"><slot name="icon">{{ resolvedIcon }}</slot></div>
        <div class="dl-toast__meta">
          <ToastTitle class="dl-toast__title">{{ title }}</ToastTitle>
          <ToastDescription v-if="description" class="dl-toast__description">{{ description }}</ToastDescription>
        </div>
      </div>
      <div v-if="actionLabel || $slots.actions" class="dl-toast__actions">
        <slot name="actions">
          <ToastAction v-if="actionLabel" alt-text="执行通知操作" class="dl-toast__action" @click="emit('action')">{{ actionLabel }}</ToastAction>
        </slot>
      </div>
      <div v-if="showProgress" class="dl-toast__progress-track" aria-hidden="true">
        <div class="dl-toast__progress" :style="{ transform: `scaleX(${resolvedProgress / 100})` }" />
      </div>
      <ToastClose v-if="closable" class="dl-toast__close" :aria-label="closeLabel">×</ToastClose>
    </ToastRoot>
    <ToastPortal>
      <ToastViewport data-dl-layer="notification" :style="{ zIndex: zIndex ?? 'var(--dl-layer-notification)' }" class="dl-toast-viewport" />
    </ToastPortal>
  </ToastProvider>
</template>

<style>
.dl-toast-viewport { position: fixed; right: 0; bottom: 0; display: grid; gap: 16px; width: min(100%, 440px); max-height: 100vh; padding: 16px; outline: none; }
.dl-toast {
  position: relative;
  display: grid;
  gap: 12px;
  width: min(100%, 408px);
  padding: 16px 18px;
  overflow: hidden;
  border: 1px solid var(--dl-border-strong);
  border-inline-start: 3px solid var(--dl-overlay-tone, var(--dl-accent));
  border-radius: var(--dl-radius-md);
  background: var(--dl-surface-solid);
  color: var(--dl-text);
  box-shadow: var(--dl-shadow);
}
.dl-toast--sm { gap: 10px; padding: 12px 14px; border-radius: 18px; }
.dl-toast--lg { gap: 14px; padding: 20px 22px; border-radius: 24px; }
.dl-toast__header { position: relative; z-index: 1; display: flex; align-items: flex-start; gap: 13px; padding-right: 30px; }
.dl-toast__icon { flex: 0 0 auto; display: grid; place-items: center; width: 36px; height: 36px; border: 1px solid var(--dl-border); border-radius: 14px; background: var(--dl-surface-hover); color: var(--dl-overlay-tone, var(--dl-accent-text)); font-size: 0.98rem; }
.dl-toast--sm .dl-toast__icon { width: 32px; height: 32px; border-radius: 12px; }
.dl-toast--lg .dl-toast__icon { width: 40px; height: 40px; }
.dl-toast__meta { display: grid; gap: 5px; min-width: 0; }
.dl-toast__title { color: var(--dl-text); font-size: 1rem; font-weight: 800; line-height: 1.2; letter-spacing: 0.01em; }
.dl-toast--sm .dl-toast__title { font-size: 0.92rem; }
.dl-toast--lg .dl-toast__title { font-size: 1.04rem; }
.dl-toast__description { color: var(--dl-text-muted); font-size: 0.92rem; line-height: 1.58; }
.dl-toast--sm .dl-toast__description { font-size: 0.86rem; }
.dl-toast--lg .dl-toast__description { font-size: 0.96rem; }
.dl-toast__actions { position: relative; z-index: 1; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.dl-toast__action { min-height: 30px; padding: 0 11px; border: 1px solid var(--dl-border); border-radius: 999px; background: var(--dl-surface-hover); color: var(--dl-overlay-tone, var(--dl-accent-text)); font-size: 0.78rem; font-weight: 800; cursor: pointer; outline: none; transition: 0.18s ease; }
.dl-toast__action:hover { transform: translateY(-1px); background: var(--dl-accent-surface-hover); }
.dl-toast__action:focus-visible { box-shadow: var(--dl-focus); }
.dl-toast__close { position: absolute; z-index: 2; top: 12px; right: 12px; display: grid; place-items: center; width: 30px; height: 30px; padding: 0; border: 1px solid var(--dl-border); border-radius: 999px; background: var(--dl-night-soft); color: var(--dl-text); cursor: pointer; outline: none; transition: 0.18s ease; }
.dl-toast__close:hover { transform: translateY(-1px); border-color: var(--dl-border-strong); background: var(--dl-surface-hover); }
.dl-toast__close:focus-visible { box-shadow: var(--dl-focus); }
.dl-toast__progress-track { position: relative; z-index: 1; height: 6px; overflow: hidden; border: 1px solid var(--dl-border); border-radius: 999px; background: var(--dl-night-soft); }
.dl-toast__progress { width: 100%; height: 100%; transform-origin: left center; border-radius: inherit; background: var(--dl-overlay-tone, var(--dl-accent)); transition: transform 180ms ease; }
.dl-toast[data-state='open'] { animation: dl-toast-in 240ms cubic-bezier(0.16, 1, 0.3, 1); }
.dl-toast[data-state='closed'] { animation: dl-toast-out 180ms ease-in; }
@keyframes dl-toast-in { from { opacity: 0; transform: translateX(28px) scale(0.98); } to { opacity: 1; transform: none; } }
@keyframes dl-toast-out { from { opacity: 1; } to { opacity: 0; transform: translateX(20px) scale(0.98); } }
</style>

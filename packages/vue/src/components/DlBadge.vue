<script setup lang="ts">
import { computed } from 'vue'
import { tv } from 'tailwind-variants'
import type { DlSize, DlTone } from '../types'

const props = withDefaults(defineProps<{
  tone?: DlTone
  size?: DlSize
  variant?: 'soft' | 'outline' | 'solid'
}>(), {
  tone: 'default',
  size: 'sm',
  variant: 'soft',
})

const badge = tv({
  base: 'inline-flex items-center gap-1.5 rounded-full border font-bold leading-none tracking-[0.02em]',
  variants: {
    size: {
      sm: 'min-h-6 px-2 text-[0.68rem]',
      md: 'min-h-7 px-2.5 text-xs',
      lg: 'min-h-9 px-3 text-sm',
    },
    tone: {
      default: '',
      accent: '',
      success: '[--dl-badge-tone:var(--dl-success)]',
      warning: '[--dl-badge-tone:var(--dl-warning)]',
      danger: '[--dl-badge-tone:var(--dl-danger)]',
      muted: '',
    },
    variant: {
      soft: '', outline: 'bg-transparent', solid: '',
    },
  },
  compoundVariants: [
    { tone: 'default', variant: 'soft', class: 'border-[var(--dl-border)] bg-[var(--dl-surface-hover)] text-[var(--dl-text-muted)]' },
    { tone: 'accent', variant: 'soft', class: 'border-[var(--dl-accent-border)] bg-[var(--dl-accent-surface)] text-[var(--dl-accent-text)]' },
    { tone: ['success', 'warning', 'danger'], variant: 'soft', class: 'border-[color-mix(in_srgb,var(--dl-badge-tone)_30%,var(--dl-border))] bg-[color-mix(in_srgb,var(--dl-badge-tone)_8%,var(--dl-surface-solid))] text-[var(--dl-badge-tone)]' },
    { tone: 'muted', variant: 'soft', class: 'border-[var(--dl-border)] bg-[var(--dl-night-soft)] text-[var(--dl-text-faint)]' },
    { tone: 'default', variant: 'outline', class: 'border-[var(--dl-border-strong)] text-[var(--dl-text-muted)]' },
    { tone: 'accent', variant: 'outline', class: 'border-[var(--dl-accent-border)] text-[var(--dl-accent-text)]' },
    { tone: ['success', 'warning', 'danger'], variant: 'outline', class: 'border-[var(--dl-badge-tone)] text-[var(--dl-badge-tone)]' },
    { tone: 'muted', variant: 'outline', class: 'border-[var(--dl-border)] text-[var(--dl-text-faint)]' },
    { tone: 'default', variant: 'solid', class: 'border-[var(--dl-border-strong)] [background:var(--dl-text)] text-[var(--dl-surface-solid)]' },
    { tone: 'accent', variant: 'solid', class: 'border-[var(--dl-accent-border)] [background:var(--dl-primary)] text-[var(--dl-button-primary-text)]' },
    { tone: ['success', 'warning', 'danger'], variant: 'solid', class: 'border-[var(--dl-badge-tone)] bg-[var(--dl-badge-tone)] text-[var(--dl-surface-solid)]' },
    { tone: 'muted', variant: 'solid', class: 'border-[var(--dl-border-strong)] bg-[var(--dl-surface-hover)] text-[var(--dl-text-muted)]' },
  ],
})
const classes = computed(() => badge({ tone: props.tone, size: props.size, variant: props.variant }))
</script>

<template>
  <span data-dl data-slot="badge" :class="classes"><slot /></span>
</template>

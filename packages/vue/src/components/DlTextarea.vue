<script setup lang="ts">
import { computed, useAttrs } from 'vue'
import { tv } from 'tailwind-variants'
import type { DlSize } from '../types'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  modelValue?: string | null
  rows?: number
  size?: DlSize
  status?: 'default' | 'success' | 'warning' | 'error'
  disabled?: boolean
}>(), {
  modelValue: '',
  size: 'md',
  rows: 2,
  status: 'default',
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()
const attrs = useAttrs()
const textarea = tv({
  base: 'block w-full resize-y rounded-[var(--dl-radius-sm)] border bg-[var(--dl-surface)] px-2.5 py-1.5 text-[var(--dl-text)] outline-none transition placeholder:text-[var(--dl-text-faint)] focus:[box-shadow:var(--dl-focus)] disabled:cursor-not-allowed disabled:opacity-50',
  variants: {
    size: {
      sm: 'text-[0.82rem]',
      md: 'text-sm leading-5',
      lg: 'px-4 py-2 text-base leading-6',
    },
    status: {
      default: 'border-[var(--dl-border)] focus:border-[var(--dl-border-focus)]',
      success: 'border-[var(--dl-success)] focus:border-[var(--dl-success)]',
      warning: 'border-[var(--dl-warning)] focus:border-[var(--dl-warning)]',
      error: 'border-[var(--dl-danger)] focus:border-[var(--dl-danger)]',
    },
  },
})
const classes = computed(() => textarea({ size: props.size, status: props.status }))
</script>

<template>
  <textarea
    v-bind="attrs"
    data-dl
    data-slot="textarea"
    :rows="rows"
    :value="modelValue ?? ''"
    :disabled="disabled"
    :class="classes"
    @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
  />
</template>

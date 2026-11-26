<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import {
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui'
import { useDlModalLayer } from '../composables/useDlLayer'
import DlChevronIcon from './DlChevronIcon.vue'
import type { DlChoicePortalOverlay } from './choice-portal.types'
import {
  buildDlTimeWheelMinutes,
  clampDlTimeWheelMinute,
  formatDlTimeWheelValue,
  parseDlTimeWheelValue,
} from './time-wheel.utils'

type WheelKind = 'hour' | 'minute'
type VirtualValue = { key: string; value: number; cycle: number }

const props = withDefaults(defineProps<{
  open?: boolean
  modelValue?: string
  placeholder?: string
  granularity?: 'hour' | 'minute'
  minuteStep?: number
  overlay?: DlChoicePortalOverlay
  clearable?: boolean
  shortcutValue?: string
  shortcutLabel?: string
  disabledTime?: (value: string) => boolean
  disabled?: boolean
  zIndex?: number
}>(), {
  open: undefined,
  modelValue: '',
  placeholder: '选择时间',
  granularity: 'minute',
  minuteStep: 5,
  overlay: 'auto',
  clearable: false,
  shortcutValue: undefined,
  shortcutLabel: '常用时间',
  disabledTime: undefined,
  disabled: false,
  zIndex: undefined,
})

const emit = defineEmits<{
  'update:open': [value: boolean]
  'update:modelValue': [value: string]
  change: [value: string]
  clear: []
}>()

const internalOpen = ref(false)
const draftHour = ref(9)
const draftMinute = ref(0)
const draftInput = ref('09:00')
const draftInputElement = ref<HTMLInputElement | null>(null)
const hourWheel = ref<HTMLElement | null>(null)
const minuteWheel = ref<HTMLElement | null>(null)
const wheelId = useId()
const { overlayZIndex, contentZIndex } = useDlModalLayer(() => props.zIndex)
const hours = Array.from({ length: 24 }, (_, value) => value)
const steppedMinutes = computed(() => props.granularity === 'hour' ? [0] : buildDlTimeWheelMinutes(props.minuteStep))
const minutes = computed(() => props.granularity === 'hour' ? [0] : [...new Set([...steppedMinutes.value, draftMinute.value])].sort((left, right) => left - right))
const resolvedOpen = computed(() => props.open ?? internalOpen.value)
const draftValue = computed(() => formatDlTimeWheelValue(draftHour.value, draftMinute.value))
const draftInputValid = computed(() => parseDlTimeWheelValue(draftInput.value) !== null)
const draftDisabled = computed(() => !draftInputValid.value || (props.disabledTime?.(draftValue.value) ?? false))
const virtualHours = computed(() => virtualValues(hours))
const virtualMinutes = computed(() => virtualValues(minutes.value))

let hourSnapTimer: ReturnType<typeof setTimeout> | undefined
let minuteSnapTimer: ReturnType<typeof setTimeout> | undefined
let hourWheelGestureTimer: ReturnType<typeof setTimeout> | undefined
let minuteWheelGestureTimer: ReturnType<typeof setTimeout> | undefined
let hourWheelGestureLocked = false
let minuteWheelGestureLocked = false
let suppressScroll = false
let suppressClickUntil = 0
let dragState: { kind: WheelKind; pointerId: number; startY: number; lastY: number; moved: boolean } | null = null

function virtualValues(values: number[]): VirtualValue[] {
  return Array.from({ length: 5 }, (_, cycle) => values.map(value => ({ key: `${cycle}-${value}`, value, cycle }))).flat()
}

function setOpen(value: boolean) {
  internalOpen.value = value
  emit('update:open', value)
}

function isDisabled(hour: number, minute: number) {
  return props.disabledTime?.(formatDlTimeWheelValue(hour, minute)) ?? false
}

function hourDisabled(hour: number) {
  return minutes.value.every(minute => isDisabled(hour, minute))
}

function wheelFor(kind: WheelKind) {
  return kind === 'hour' ? hourWheel.value : minuteWheel.value
}

function valuesFor(kind: WheelKind) {
  return kind === 'hour' ? hours : minutes.value
}

function scrollToValue(kind: WheelKind, value: number, behavior: ScrollBehavior = 'auto') {
  const wheel = wheelFor(kind)
  const target = wheel?.querySelector<HTMLElement>(`[data-cycle="2"][data-wheel-value="${value}"]`)
  if (!wheel || !target) return
  const top = target.offsetTop - (wheel.clientHeight - target.offsetHeight) / 2
  if (behavior === 'auto' || typeof wheel.scrollTo !== 'function') wheel.scrollTop = top
  else wheel.scrollTo({ top, behavior })
}

function syncWheels() {
  nextTick(() => {
    suppressScroll = true
    scrollToValue('hour', draftHour.value)
    scrollToValue('minute', draftMinute.value)
    requestAnimationFrame(() => { suppressScroll = false })
  })
}

function initializeDraft() {
  const parsed = parseDlTimeWheelValue(props.modelValue)
  const now = new Date()
  draftHour.value = parsed?.hour ?? now.getHours()
  draftMinute.value = props.granularity === 'hour'
    ? 0
    : parsed?.minute ?? clampDlTimeWheelMinute(now.getMinutes(), props.minuteStep)
}

function closeWheel() {
  setOpen(false)
}

function selectValue(kind: WheelKind, value: number, smooth = true) {
  if (kind === 'hour') {
    if (hourDisabled(value)) return
    draftHour.value = value
    if (isDisabled(value, draftMinute.value)) {
      draftMinute.value = minutes.value.find(minute => !isDisabled(value, minute)) ?? draftMinute.value
    }
  } else {
    if (isDisabled(draftHour.value, value)) return
    draftMinute.value = value
  }
  nextTick(() => scrollToValue(kind, value, smooth ? 'smooth' : 'auto'))
}

function selectableWheelValue(kind: WheelKind, value: number) {
  return kind === 'hour' ? !hourDisabled(value) : !isDisabled(draftHour.value, value)
}

function stepWheel(kind: WheelKind, direction: -1 | 1) {
  const values = valuesFor(kind)
  const current = kind === 'hour' ? draftHour.value : draftMinute.value
  const currentIndex = Math.max(0, values.indexOf(current))
  for (let offset = 1; offset <= values.length; offset += 1) {
    const candidate = values[(currentIndex + direction * offset + values.length) % values.length]
    if (candidate !== undefined && selectableWheelValue(kind, candidate)) {
      selectValue(kind, candidate)
      return
    }
  }
}

function releaseWheelGesture(kind: WheelKind) {
  if (kind === 'hour') hourWheelGestureLocked = false
  else minuteWheelGestureLocked = false
}

function handleMouseWheel(kind: WheelKind, event: WheelEvent) {
  if (props.disabled || dragState) return
  const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX
  if (!Number.isFinite(delta) || delta === 0) return

  const locked = kind === 'hour' ? hourWheelGestureLocked : minuteWheelGestureLocked
  const timer = kind === 'hour' ? hourWheelGestureTimer : minuteWheelGestureTimer
  if (timer) clearTimeout(timer)
  if (!locked) {
    if (kind === 'hour') hourWheelGestureLocked = true
    else minuteWheelGestureLocked = true
    stepWheel(kind, delta < 0 ? -1 : 1)
  }
  const nextTimer = setTimeout(() => releaseWheelGesture(kind), 72)
  if (kind === 'hour') hourWheelGestureTimer = nextTimer
  else minuteWheelGestureTimer = nextTimer
}

function cleanDraftInput(value: string) {
  const normalized = value.replace(/：/g, ':').replace(/[^\d:]/g, '')
  if (normalized.includes(':')) {
    const [hour = '', minute = ''] = normalized.split(':')
    return `${hour.slice(0, 2)}:${minute.slice(0, 2)}`
  }
  const digits = normalized.slice(0, 4)
  return digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits
}

function applyDraftInput(value: string, normalize = false) {
  const next = cleanDraftInput(value)
  draftInput.value = next
  let parsed = parseDlTimeWheelValue(next)

  if (!parsed && normalize) {
    const matched = /^(\d{1,2})(?::(\d{1,2}))?$/.exec(next)
    if (matched) {
      const hour = Number(matched[1])
      const minute = props.granularity === 'hour' ? 0 : Number(matched[2] ?? 0)
      const candidate = formatDlTimeWheelValue(hour, minute)
      parsed = parseDlTimeWheelValue(candidate)
      if (parsed) draftInput.value = candidate
    }
  }

  if (!parsed) {
    if (normalize) draftInput.value = draftValue.value
    return
  }

  draftHour.value = parsed.hour
  draftMinute.value = props.granularity === 'hour' ? 0 : parsed.minute
  if (props.granularity === 'hour') draftInput.value = formatDlTimeWheelValue(parsed.hour, 0)
  syncWheels()
}

function handleDraftInput(event: Event) {
  applyDraftInput((event.currentTarget as HTMLInputElement).value)
}

function handleDraftInputKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter') {
    event.preventDefault()
    applyDraftInput(draftInput.value, true)
    nextTick(commitValue)
  } else if (event.key === 'Escape') {
    event.preventDefault()
    closeWheel()
  }
}

function selectDraftInput(event: FocusEvent) {
  ;(event.currentTarget as HTMLInputElement).select()
}

function selectClicked(kind: WheelKind, value: number) {
  if (performance.now() < suppressClickUntil) return
  selectValue(kind, value)
}

function nudgeTarget(kind: WheelKind, direction: -1 | 1) {
  if (kind === 'hour') {
    return { hour: (draftHour.value + direction + 24) % 24, minute: draftMinute.value }
  }
  const total = (draftHour.value * 60 + draftMinute.value + direction + 1440) % 1440
  return { hour: Math.floor(total / 60), minute: total % 60 }
}

function canNudge(kind: WheelKind, direction: -1 | 1) {
  const target = nudgeTarget(kind, direction)
  return !isDisabled(target.hour, target.minute)
}

function nudgeTime(kind: WheelKind, direction: -1 | 1) {
  const target = nudgeTarget(kind, direction)
  if (isDisabled(target.hour, target.minute)) return
  draftHour.value = target.hour
  draftMinute.value = target.minute
  syncWheels()
}

function nudgeMany(kind: WheelKind, amount: number) {
  const direction: -1 | 1 = amount < 0 ? -1 : 1
  for (let index = 0; index < Math.abs(amount); index++) {
    const target = nudgeTarget(kind, direction)
    if (isDisabled(target.hour, target.minute)) break
    draftHour.value = target.hour
    draftMinute.value = target.minute
  }
  syncWheels()
}

function selectEdge(kind: WheelKind, edge: 'first' | 'last') {
  const values = valuesFor(kind)
  const ordered = edge === 'first' ? values : [...values].reverse()
  const value = ordered.find(candidate => kind === 'hour'
    ? !isDisabled(candidate, draftMinute.value)
    : !isDisabled(draftHour.value, candidate))
  if (value !== undefined) selectValue(kind, value, false)
}

function handleWheelKeydown(kind: WheelKind, event: KeyboardEvent) {
  if (props.disabled) return
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault()
    nudgeTime(kind, event.key === 'ArrowUp' ? -1 : 1)
  }
  else if (event.key === 'PageUp' || event.key === 'PageDown') {
    event.preventDefault()
    const direction = event.key === 'PageUp' ? -1 : 1
    nudgeMany(kind, direction * (kind === 'hour' ? 4 : 5))
  }
  else if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault()
    selectEdge(kind, event.key === 'Home' ? 'first' : 'last')
  }
  else if (event.key === 'Enter' && event.target === event.currentTarget) {
    event.preventDefault()
    commitValue()
  }
  else if (event.key === 'Escape') {
    event.preventDefault()
    closeWheel()
  }
}

function centeredValue(kind: WheelKind) {
  const wheel = wheelFor(kind)
  if (!wheel) return null
  const center = wheel.scrollTop + wheel.clientHeight / 2
  let nearest: HTMLElement | null = null
  let distance = Number.POSITIVE_INFINITY
  for (const option of wheel.querySelectorAll<HTMLElement>('[data-wheel-value]')) {
    const optionDistance = Math.abs(option.offsetTop + option.offsetHeight / 2 - center)
    if (optionDistance < distance) {
      nearest = option
      distance = optionDistance
    }
  }
  const value = Number(nearest?.dataset.wheelValue)
  return Number.isFinite(value) ? value : null
}

function normalizeInfiniteWheel(kind: WheelKind) {
  const wheel = wheelFor(kind)
  const values = valuesFor(kind)
  if (!wheel || !values.length) return
  const cycleHeight = values.length * 48
  if (wheel.scrollTop < cycleHeight) wheel.scrollTop += cycleHeight * 2
  else if (wheel.scrollTop > cycleHeight * 3) wheel.scrollTop -= cycleHeight * 2
}

function syncCentered(kind: WheelKind) {
  const value = centeredValue(kind)
  if (value === null) return
  selectValue(kind, value, false)
}

function handleScroll(kind: WheelKind) {
  if (suppressScroll || dragState) return
  normalizeInfiniteWheel(kind)
  const timer = kind === 'hour' ? hourSnapTimer : minuteSnapTimer
  if (timer) clearTimeout(timer)
  const nextTimer = setTimeout(() => syncCentered(kind), 110)
  if (kind === 'hour') hourSnapTimer = nextTimer
  else minuteSnapTimer = nextTimer
}

function beginDrag(kind: WheelKind, event: PointerEvent) {
  if (event.pointerType !== 'mouse' || event.button !== 0) return
  dragState = { kind, pointerId: event.pointerId, startY: event.clientY, lastY: event.clientY, moved: false }
  ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
}

function moveDrag(event: PointerEvent) {
  if (!dragState || dragState.pointerId !== event.pointerId) return
  const wheel = wheelFor(dragState.kind)
  if (!wheel) return
  const delta = event.clientY - dragState.lastY
  dragState.lastY = event.clientY
  if (Math.abs(event.clientY - dragState.startY) > 5) dragState.moved = true
  if (!dragState.moved) return
  event.preventDefault()
  wheel.scrollTop -= delta
  normalizeInfiniteWheel(dragState.kind)
}

function endDrag(event: PointerEvent) {
  if (!dragState || dragState.pointerId !== event.pointerId) return
  const { kind, moved } = dragState
  dragState = null
  if (moved) suppressClickUntil = performance.now() + 180
  syncCentered(kind)
}

function applyShortcut() {
  const shortcut = parseDlTimeWheelValue(props.shortcutValue)
  if (!shortcut) return
  const minute = props.granularity === 'hour' ? 0 : shortcut.minute
  if (isDisabled(shortcut.hour, minute)) return
  draftHour.value = shortcut.hour
  draftMinute.value = minute
  syncWheels()
}

function clearValue(event?: MouseEvent) {
  event?.preventDefault()
  event?.stopPropagation()
  emit('update:modelValue', '')
  emit('change', '')
  emit('clear')
  if (resolvedOpen.value) closeWheel()
}

function commitValue() {
  if (draftDisabled.value) return
  emit('update:modelValue', draftValue.value)
  emit('change', draftValue.value)
  closeWheel()
}

function focusPanel(event: Event) {
  event.preventDefault()
  nextTick(() => {
    draftInputElement.value?.focus()
    draftInputElement.value?.select()
  })
}

watch(resolvedOpen, open => {
  if (!open) return
  initializeDraft()
  syncWheels()
}, { immediate: true })

watch(() => props.minuteStep, () => {
  draftMinute.value = clampDlTimeWheelMinute(draftMinute.value, props.minuteStep)
  if (resolvedOpen.value) syncWheels()
})

watch(draftValue, value => { draftInput.value = value }, { immediate: true })

onBeforeUnmount(() => {
  if (hourSnapTimer) clearTimeout(hourSnapTimer)
  if (minuteSnapTimer) clearTimeout(minuteSnapTimer)
  if (hourWheelGestureTimer) clearTimeout(hourWheelGestureTimer)
  if (minuteWheelGestureTimer) clearTimeout(minuteWheelGestureTimer)
})
</script>

<template>
  <DialogRoot :open="resolvedOpen" @update:open="setOpen">
    <DialogPortal>
      <DialogOverlay data-dl data-dl-layer="overlay" class="dl-time-wheel__overlay" :style="{ zIndex: overlayZIndex }" />
      <DialogContent
        data-dl
        data-slot="time-wheel-panel"
        data-dl-layer="modal"
        class="dl-time-wheel__panel"
        :data-overlay="overlay"
        :style="{ zIndex: contentZIndex }"
        @open-auto-focus="focusPanel"
      >
        <header class="dl-time-wheel__header">
          <div><small>TIME WHEEL</small><DialogTitle>{{ placeholder }}</DialogTitle><DialogDescription>直接输入时间，或滚动、拖动小时与分钟；鼠标滚轮每次移动一格。</DialogDescription></div>
          <button type="button" class="dl-time-wheel__close" aria-label="关闭时间选择器" @click="closeWheel">×</button>
        </header>

        <div class="dl-time-wheel__summary" :data-disabled="draftDisabled || undefined">
          <label :for="`${wheelId}-input`">输入时间</label>
          <input
            ref="draftInputElement"
            :id="`${wheelId}-input`"
            class="dl-time-wheel__summary-input"
            :value="draftInput"
            inputmode="numeric"
            maxlength="5"
            autocomplete="off"
            spellcheck="false"
            placeholder="HH:mm"
            aria-label="输入时间，格式为小时冒号分钟"
            :aria-invalid="draftDisabled || undefined"
            :disabled="disabled"
            @input="handleDraftInput"
            @blur="applyDraftInput(draftInput, true)"
            @focus="selectDraftInput"
            @keydown="handleDraftInputKeydown"
          >
          <small v-if="!draftInputValid">请输入 00:00–23:59</small>
          <small v-else-if="draftDisabled">该时间不可用</small>
        </div>

        <div class="dl-time-wheel__columns" :data-granularity="granularity">
          <section><h3>小时</h3><span class="dl-time-wheel__band" aria-hidden="true" />
            <div ref="hourWheel" class="dl-time-wheel__viewport" role="listbox" aria-label="小时" :aria-activedescendant="`${wheelId}-hour-${draftHour}`" aria-keyshortcuts="ArrowUp ArrowDown PageUp PageDown Home End Enter Escape" tabindex="0" @keydown="handleWheelKeydown('hour', $event)" @wheel.prevent="handleMouseWheel('hour', $event)" @scroll.passive="handleScroll('hour')" @pointerdown.capture="beginDrag('hour', $event)" @pointermove="moveDrag" @pointerup="endDrag" @pointercancel="endDrag">
              <button v-for="item in virtualHours" :id="item.cycle === 2 ? `${wheelId}-hour-${item.value}` : undefined" :key="item.key" type="button" :role="item.cycle === 2 ? 'option' : 'presentation'" :aria-hidden="item.cycle === 2 ? undefined : true" :aria-selected="item.cycle === 2 ? item.value === draftHour : undefined" :data-cycle="item.cycle" :data-wheel-value="item.value" tabindex="-1" :class="{ 'is-selected': item.value === draftHour }" :disabled="hourDisabled(item.value)" @click="selectClicked('hour', item.value)">{{ item.value }}</button>
            </div>
            <span class="dl-time-wheel__stepper" data-slot="time-wheel-hour-stepper">
              <button type="button" aria-label="小时增加 1" :disabled="!canNudge('hour', 1)" @click="nudgeTime('hour', 1)"><DlChevronIcon direction="up" /></button>
              <button type="button" aria-label="小时减少 1" :disabled="!canNudge('hour', -1)" @click="nudgeTime('hour', -1)"><DlChevronIcon /></button>
            </span>
          </section>
          <i v-if="granularity === 'minute'" aria-hidden="true">:</i>
          <section v-if="granularity === 'minute'"><h3>分钟</h3><span class="dl-time-wheel__band" aria-hidden="true" />
            <div ref="minuteWheel" class="dl-time-wheel__viewport" role="listbox" aria-label="分钟" :aria-activedescendant="`${wheelId}-minute-${draftMinute}`" aria-keyshortcuts="ArrowUp ArrowDown PageUp PageDown Home End Enter Escape" tabindex="0" @keydown="handleWheelKeydown('minute', $event)" @wheel.prevent="handleMouseWheel('minute', $event)" @scroll.passive="handleScroll('minute')" @pointerdown.capture="beginDrag('minute', $event)" @pointermove="moveDrag" @pointerup="endDrag" @pointercancel="endDrag">
              <button v-for="item in virtualMinutes" :id="item.cycle === 2 ? `${wheelId}-minute-${item.value}` : undefined" :key="item.key" type="button" :role="item.cycle === 2 ? 'option' : 'presentation'" :aria-hidden="item.cycle === 2 ? undefined : true" :aria-selected="item.cycle === 2 ? item.value === draftMinute : undefined" :data-cycle="item.cycle" :data-wheel-value="item.value" tabindex="-1" :class="{ 'is-selected': item.value === draftMinute }" :disabled="isDisabled(draftHour, item.value)" @click="selectClicked('minute', item.value)">{{ String(item.value).padStart(2, '0') }}</button>
            </div>
            <span class="dl-time-wheel__stepper" data-slot="time-wheel-minute-stepper">
              <button type="button" aria-label="分钟增加 1" :disabled="!canNudge('minute', 1)" @click="nudgeTime('minute', 1)"><DlChevronIcon direction="up" /></button>
              <button type="button" aria-label="分钟减少 1" :disabled="!canNudge('minute', -1)" @click="nudgeTime('minute', -1)"><DlChevronIcon /></button>
            </span>
          </section>
        </div>

        <footer>
          <button v-if="clearable" type="button" class="dl-time-wheel__ghost" @click="clearValue()">清除</button>
          <button v-if="shortcutValue" type="button" class="dl-time-wheel__ghost" :disabled="!parseDlTimeWheelValue(shortcutValue) || disabledTime?.(shortcutValue)" @click="applyShortcut">{{ shortcutLabel }}</button>
          <span />
          <button type="button" class="dl-time-wheel__ghost" @click="closeWheel">取消</button>
          <button type="button" class="dl-time-wheel__primary" :disabled="draftDisabled" @click="commitValue">应用</button>
        </footer>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.dl-time-wheel__overlay { position: fixed; inset: 0; background: rgb(7 14 11 / 46%); backdrop-filter: blur(12px) saturate(108%); }
.dl-time-wheel__panel { position: fixed; top: 50%; left: 50%; display: grid; width: min(calc(100vw - 32px), 590px); max-height: min(90vh, 760px); grid-template-rows: auto auto minmax(0, 1fr) auto; gap: 16px; overflow: hidden; padding: 22px; border: 1px solid var(--dl-border-strong); border-radius: 28px; background: var(--dl-panel); color: var(--dl-text); box-shadow: 0 34px 100px rgb(0 0 0 / 45%), inset 0 1px 0 rgb(255 255 255 / 12%); outline: none; transform: translate(-50%, -50%); }
.dl-time-wheel__overlay[data-state='open'] { animation: dl-time-wheel-fade .16s ease-out; }
.dl-time-wheel__panel[data-state='open'] { animation: dl-time-wheel-in .2s cubic-bezier(.2,.8,.2,1); }
.dl-time-wheel__header { display: flex; min-width: 0; align-items: flex-start; justify-content: space-between; gap: 18px; }
.dl-time-wheel__header > div { display: grid; min-width: 0; gap: 5px; }
.dl-time-wheel__header small { color: var(--dl-accent-text); font-size: .62rem; font-weight: 900; letter-spacing: .18em; }
.dl-time-wheel__header h2 { margin: 0; font-size: 1.18rem; }
.dl-time-wheel__header p { margin: 0; color: var(--dl-text-faint); font-size: .72rem; }
.dl-time-wheel__close { display: grid; width: 38px; height: 38px; flex: 0 0 auto; place-items: center; border: 1px solid var(--dl-border); border-radius: 50%; background: var(--dl-surface); color: var(--dl-text-faint); font-size: 1.15rem; cursor: pointer; }
.dl-time-wheel__close:hover { border-color: var(--dl-border-strong); background: var(--dl-surface-hover); color: var(--dl-text); }
.dl-time-wheel__summary { position: relative; display: grid; min-height: 76px; gap: 3px; padding: 10px 0 8px; border: 1px solid var(--dl-accent-border); border-radius: 16px; background: var(--dl-accent-surface); }
.dl-time-wheel__summary > label { padding-inline: 16px; color: var(--dl-text-faint); font-size: .66rem; }
.dl-time-wheel__summary-input { width: calc(100% - 24px); min-height: 40px; margin-inline: 12px; border: 0; border-radius: 10px; background: transparent; color: var(--dl-accent-text); font: 800 1.65rem/1 monospace; letter-spacing: .08em; text-align: center; outline: none; }
.dl-time-wheel__summary-input::placeholder { color: var(--dl-text-faint); opacity: .55; }
.dl-time-wheel__summary-input:focus-visible { background: color-mix(in srgb, var(--dl-surface) 46%, transparent); box-shadow: inset var(--dl-focus); }
.dl-time-wheel__summary small { position: absolute; top: 11px; right: 16px; color: #d84d57; font-size: .65rem; }
.dl-time-wheel__summary[data-disabled] { border-color: color-mix(in srgb, #d84d57 48%, var(--dl-border)); }
.dl-time-wheel__columns { display: grid; min-height: 0; grid-template-columns: minmax(0, 1fr) 16px minmax(0, 1fr); align-items: center; gap: 12px; }
.dl-time-wheel__columns[data-granularity='hour'] { width: min(100%, 240px); grid-template-columns: minmax(0, 1fr); justify-self: center; }
.dl-time-wheel__columns > section { position: relative; display: grid; min-width: 0; gap: 7px; overflow: hidden; }
.dl-time-wheel__columns h3 { z-index: 2; margin: 0; color: var(--dl-text-faint); font-size: .64rem; text-align: center; }
.dl-time-wheel__columns > i { display: grid; place-items: center; color: var(--dl-accent-text); font: 900 1.45rem/1 monospace; }
.dl-time-wheel__band { position: absolute; top: calc(50% + 2px); right: 4px; left: 4px; height: 48px; border: 1px solid var(--dl-accent-border); border-radius: 13px; background: var(--dl-accent-surface); pointer-events: none; transform: translateY(-50%); }
.dl-time-wheel__viewport { height: 264px; padding-block: 108px; overflow-y: auto; overscroll-behavior: contain; scroll-snap-type: y mandatory; scrollbar-width: none; cursor: grab; outline: none; touch-action: pan-y; }
.dl-time-wheel__viewport:active { cursor: grabbing; }
.dl-time-wheel__viewport::-webkit-scrollbar { display: none; }
.dl-time-wheel__viewport:focus-visible { box-shadow: inset var(--dl-focus); }
.dl-time-wheel__viewport button { display: block; width: 100%; height: 48px; scroll-snap-align: center; border: 0; border-radius: 12px; background: transparent; color: var(--dl-text-faint); font: 700 1rem/1 monospace; cursor: pointer; outline: none; transition: color .12s ease, font-size .12s ease; }
.dl-time-wheel__viewport button.is-selected { color: var(--dl-accent-text); font-size: 1.3rem; }
.dl-time-wheel__viewport button:focus-visible { box-shadow: var(--dl-focus); }
.dl-time-wheel__viewport button:disabled { cursor: not-allowed; opacity: .2; }
.dl-time-wheel__stepper { position: absolute; z-index: 3; top: calc(50% + 2px); right: 9px; display: grid; overflow: hidden; border: 1px solid var(--dl-border-strong); border-radius: 8px; background: var(--dl-panel); box-shadow: 0 4px 14px rgb(0 0 0 / 18%); transform: translateY(-50%); }
.dl-time-wheel__stepper button { display: grid; width: 28px; height: 22px; place-items: center; border: 0; background: transparent; color: var(--dl-text-muted); font: 700 .52rem/1 sans-serif; cursor: pointer; transition: background-color .14s ease, color .14s ease; }
.dl-time-wheel__stepper button + button { border-top: 1px solid var(--dl-border); }
.dl-time-wheel__stepper button:hover:not(:disabled) { background: var(--dl-surface-hover); color: var(--dl-accent-text); }
.dl-time-wheel__stepper button:focus-visible { position: relative; z-index: 1; outline: none; box-shadow: inset var(--dl-focus); }
.dl-time-wheel__stepper button:disabled { cursor: not-allowed; opacity: .3; }
.dl-time-wheel__panel footer { display: flex; align-items: center; gap: 8px; padding-top: 14px; border-top: 1px solid var(--dl-border); }
.dl-time-wheel__panel footer > span { flex: 1; }
.dl-time-wheel__ghost, .dl-time-wheel__primary { min-height: 36px; padding: 0 14px; border-radius: 10px; font-size: .72rem; font-weight: 800; cursor: pointer; }
.dl-time-wheel__ghost { border: 1px solid var(--dl-border); background: var(--dl-surface); color: var(--dl-text-muted); }
.dl-time-wheel__ghost:hover { border-color: var(--dl-border-strong); background: var(--dl-surface-hover); color: var(--dl-text); }
.dl-time-wheel__primary { border: 1px solid var(--dl-button-primary-border); background: var(--dl-button-primary-bg); color: var(--dl-button-primary-text); box-shadow: var(--dl-button-primary-shadow); }
.dl-time-wheel__primary:hover { background: var(--dl-button-primary-bg-hover); }
.dl-time-wheel__ghost:disabled, .dl-time-wheel__primary:disabled { cursor: not-allowed; opacity: .45; }
.dl-time-wheel__panel[data-overlay='drawer'] { top: auto; bottom: 0; width: min(100vw, 650px); border-bottom: 0; border-radius: 28px 28px 0 0; transform: translate(-50%, 0); }
@keyframes dl-time-wheel-fade { from { opacity: 0; } }
@keyframes dl-time-wheel-in { from { opacity: 0; transform: translate(-50%, -47%) scale(.96); } }
@media (max-width: 720px) {
  .dl-time-wheel__panel[data-overlay='auto'] { top: auto; bottom: 0; left: 0; width: 100%; max-height: 92dvh; padding: 18px 16px max(18px, env(safe-area-inset-bottom)); border-right: 0; border-bottom: 0; border-left: 0; border-radius: 26px 26px 0 0; transform: none; }
  .dl-time-wheel__viewport { height: 240px; padding-block: 96px; }
  .dl-time-wheel__panel footer { flex-wrap: wrap; }
}
@media (max-height: 560px) and (orientation: landscape) {
  .dl-time-wheel__panel { width: min(calc(100vw - 24px), 760px); grid-template-columns: minmax(160px, .7fr) minmax(320px, 1.3fr); grid-template-rows: auto minmax(0, 1fr) auto; }
  .dl-time-wheel__header { grid-column: 1; }
  .dl-time-wheel__summary { grid-column: 1; align-self: start; }
  .dl-time-wheel__columns { grid-column: 2; grid-row: 1 / 3; }
  .dl-time-wheel__panel footer { grid-column: 1 / -1; }
  .dl-time-wheel__viewport { height: 196px; padding-block: 74px; }
}
@media (prefers-reduced-motion: reduce) {
  .dl-time-wheel__overlay, .dl-time-wheel__panel { animation: none !important; }
  .dl-time-wheel__viewport { scroll-behavior: auto; }
}
</style>

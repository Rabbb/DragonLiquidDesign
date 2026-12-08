import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { DlThemeButton, DLThemeButton } from '../managed-components'
import { createDlTheme, dlThemePresets } from '../theme'
import Dropdown from './DlDropdownMenu.vue'

globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }
HTMLElement.prototype.scrollIntoView = () => {}
const cleanups: (() => void)[] = []
afterEach(() => { cleanups.splice(0).forEach(fn => fn()); document.body.innerHTML = ''; localStorage.clear(); vi.restoreAllMocks() })

async function setup() {
  const theme = createDlTheme({ storageKey: 'theme-button-test', mode: 'light' })
  const selected = vi.fn()
  const wrapper = mount(DlThemeButton, { attachTo: document.body, global: { plugins: [theme] }, attrs: { onSelect: selected } })
  cleanups.push(() => { wrapper.unmount(); theme.destroy() })
  const menu = wrapper.findComponent(Dropdown)
  const open = async () => { menu.vm.$emit('update:open', true); await flushPromises() }
  const item = (name: string) => [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(el => el.textContent?.includes(name))!
  const hover = async (name: string) => {
    const event = new Event('pointermove', { bubbles: true })
    Object.defineProperty(event, 'pointerType', { value: 'mouse' })
    item(name).dispatchEvent(event)
    await flushPromises()
  }
  await open()
  return { theme, wrapper, menu, open, item, hover, selected }
}

it('exports aliases and six fixed colors for every preset, with inheritance and fallback', async () => {
  expect(DLThemeButton).toBe(DlThemeButton)
  expect(dlThemePresets.every(item => item.previewColors?.length === 6)).toBe(true)
  const { theme, item } = await setup()
  theme.registerTheme({ name: 'inherited', label: 'Inherited', colorScheme: 'dark', base: 'forest' })
  theme.registerTheme({ name: 'fallback', label: 'Fallback', colorScheme: 'light' })
  await flushPromises()
  const colors = (name: string) => [...item(name).querySelectorAll<HTMLElement>('.dl-theme-button__palette > span')].map(el => el.style.backgroundColor)
  expect(colors('Inherited')).toEqual(colors('Dragon Forest'))
  expect(colors('Fallback')).toEqual(colors('White'))
  expect(colors('Dragon Forest')).not.toEqual(colors('龍琉'))
})

it('previews without persisting and commits only on selection', async () => {
  const { theme, hover, item, menu, selected, open } = await setup()
  const saved = localStorage.getItem('theme-button-test')
  await hover('龍琉')
  expect(theme.activeTheme.value).toBe('dragon-liquid')
  expect(theme.themeOverride.value).toBeUndefined()
  expect(localStorage.getItem('theme-button-test')).toBe(saved)
  expect(item('White').querySelector('[aria-label="已选主题"]')).not.toBeNull()
  item('龍琉').dispatchEvent(new Event('pointerleave'))
  await flushPromises()
  expect(theme.activeTheme.value).toBe('white')
  await open()
  await hover('龍琉')
  menu.vm.$emit('select', 'dragon-liquid')
  await flushPromises()
  expect(theme.themeOverride.value).toBe('dragon-liquid')
  expect(theme.previewTheme.value).toBeUndefined()
  expect(selected).toHaveBeenCalledWith('dragon-liquid')
  expect(localStorage.getItem('theme-button-test')).not.toBe(saved)
})

it('clears keyboard preview on route changes, blur and unmount', async () => {
  const { theme, wrapper, item, open, hover } = await setup()
  item('龍琉').focus()
  await flushPromises()
  expect(theme.previewTheme.value).toBe('dragon-liquid')
  await wrapper.setProps({ resetKey: '/next' })
  expect(theme.previewTheme.value).toBeUndefined()
  await open()
  await hover('龍琉')
  window.dispatchEvent(new Event('blur'))
  await flushPromises()
  expect(theme.previewTheme.value).toBeUndefined()
  await open()
  await hover('龍琉')
  wrapper.unmount()
  expect(theme.previewTheme.value).toBeUndefined()
})

it('restores previews when hidden or cancelled, and accepts keyboard confirmation', async () => {
  const { theme, item, open, hover, menu } = await setup()
  await hover('龍琉')
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
  document.dispatchEvent(new Event('visibilitychange'))
  await flushPromises()
  expect(theme.previewTheme.value).toBeUndefined()
  vi.restoreAllMocks()
  await open()
  await hover('Dragon Forest')
  menu.vm.$emit('update:open', false)
  await flushPromises()
  expect(theme.previewTheme.value).toBeUndefined()
  await open()
  item('龍琉').focus()
  item('龍琉').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  await flushPromises()
  expect(theme.themeOverride.value).toBe('dragon-liquid')
  expect(theme.previewTheme.value).toBeUndefined()
  const restored = createDlTheme({ storageKey: 'theme-button-test' })
  expect(restored.themeOverride.value).toBe('dragon-liquid')
  restored.destroy()
})

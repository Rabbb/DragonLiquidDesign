import { createApp, h } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDlTheme, dlThemePresets } from './theme'

function mockSystemTheme(initialDark = false) {
  let matches = initialDark
  const listeners = new Set<(event: MediaQueryListEvent) => void>()
  const mediaQuery = {
    get matches() { return matches },
    media: '(prefers-color-scheme: dark)',
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn((_type: string, listener: (event: MediaQueryListEvent) => void) => listeners.add(listener)),
    removeEventListener: vi.fn((_type: string, listener: (event: MediaQueryListEvent) => void) => listeners.delete(listener)),
    dispatchEvent: vi.fn(() => true),
  } as unknown as MediaQueryList

  vi.stubGlobal('matchMedia', vi.fn(() => mediaQuery))

  return {
    setDark(next: boolean) {
      matches = next
      const event = { matches: next, media: mediaQuery.media } as MediaQueryListEvent
      listeners.forEach(listener => listener(event))
    },
  }
}

function installTheme(theme: ReturnType<typeof createDlTheme>) {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({ render: () => h('div') })
  app.use(theme)
  app.mount(host)
  return () => {
    app.unmount()
    host.remove()
    theme.destroy()
  }
}

beforeEach(() => {
  document.documentElement.removeAttribute('style')
  document.documentElement.removeAttribute('data-dl-theme')
  document.documentElement.removeAttribute('data-dl-theme-base')
  document.documentElement.removeAttribute('data-dl-theme-mode')
  document.documentElement.removeAttribute('data-dl-color-mode')
  window.localStorage.clear()
})

afterEach(() => vi.unstubAllGlobals())

describe('createDlTheme', () => {
  it('restores Dragon Liquid from storage and clears its palette overrides when switching to Forest', () => {
    mockSystemTheme(false)
    const storageKey = 'legacy-palette-test'
    const theme = createDlTheme({ storageKey })
    const cleanup = installTheme(theme)
    const root = document.documentElement
    theme.setTheme('dragon-liquid')
    expect(root.dataset.dlTheme).toBe('dragon-liquid')
    expect(root.style.getPropertyValue('--dragon-orange')).toBe('#efc373')
    expect(root.style.getPropertyValue('--dl-surface')).toBe('#27352d')
    const restored = createDlTheme({ storageKey })
    expect(restored.activeTheme.value).toBe('dragon-liquid')
    theme.setTheme('forest')
    expect(root.dataset.dlTheme).toBe('forest')
    expect(root.style.getPropertyValue('--dragon-orange')).toBe('')
    expect(root.style.getPropertyValue('--dl-surface')).toBe('#222f2a')
    theme.clearThemeOverride()
    expect(root.dataset.dlTheme).toBe('white')
    cleanup()
  })

  it('previews without persisting and restores the committed or system palette', () => {
    const system = mockSystemTheme(false)
    const theme = createDlTheme({storageKey:'theme-preview-test'})
    const cleanup = installTheme(theme)
    theme.setTheme('white')
    const saved = localStorage.getItem('theme-preview-test')
    theme.setPreviewTheme('forest')
    expect(theme.activeTheme.value).toBe('forest')
    expect(theme.themeOverride.value).toBe('white')
    expect(localStorage.getItem('theme-preview-test')).toBe(saved)
    theme.setPreviewTheme(null)
    expect(theme.activeTheme.value).toBe('white')
    theme.setPreviewTheme('black'); theme.setTheme('dragon-liquid'); theme.setPreviewTheme(null)
    expect(theme.activeTheme.value).toBe('dragon-liquid')
    theme.setMode('system'); theme.setPreviewTheme('white'); system.setDark(true); theme.setPreviewTheme(null)
    expect(theme.activeTheme.value).toBe('black')
    cleanup()
  })
  it('offers the two document palettes and both Dragon themes', () => {
    const names = dlThemePresets.map(theme => theme.name)
    expect(names).toEqual(['white', 'black', 'forest', 'dragon-liquid'])
    for (const preset of dlThemePresets) {
      const values = Object.values(preset.tokens ?? {})
      for (const value of values) {
        expect(value).not.toContain('gradient(')
      }
    }
  })

  it('uses the saved color mode when its former palette is unavailable', () => {
    mockSystemTheme(false)
    const storageKey = 'retired-theme'
    const preference = JSON.stringify({ mode: 'dark', themeOverride: 'midnight' })
    window.localStorage.setItem(storageKey, preference)
    const theme = createDlTheme({ storageKey })
    expect(theme.activeTheme.value).toBe('black')
  })

  it('follows the browser color scheme using white by day and black by night', () => {
    const system = mockSystemTheme(false)
    const theme = createDlTheme()
    const cleanup = installTheme(theme)

    expect(theme.activeTheme.value).toBe('white')
    expect(document.documentElement.dataset.dlColorMode).toBe('light')

    system.setDark(true)
    expect(theme.activeTheme.value).toBe('black')
    expect(document.documentElement.dataset.dlColorMode).toBe('dark')
    cleanup()
  })

  it('allows light and dark browser modes to map to the same palette', () => {
    mockSystemTheme(true)
    const theme = createDlTheme({ lightTheme: 'white', darkTheme: 'white' })
    const cleanup = installTheme(theme)

    expect(theme.resolvedMode.value).toBe('dark')
    expect(theme.activeTheme.value).toBe('white')
    expect(document.documentElement.dataset.dlColorMode).toBe('light')
    cleanup()
  })

  it('supports manual built-in and custom theme selection', () => {
    mockSystemTheme(false)
    const theme = createDlTheme({
      themes: [{
        name: 'brand-theme',
        colorScheme: 'light',
        base: 'white',
        tokens: { '--dl-accent': '#345678' },
      }],
    })
    const cleanup = installTheme(theme)

    theme.setTheme('forest')
    expect(document.documentElement.dataset.dlTheme).toBe('forest')
    expect(document.documentElement.dataset.dlThemeBase).toBe('black')
    expect(document.documentElement.style.getPropertyValue('--dragon-green')).toBe('#a1d6b6')

    theme.setTheme('brand-theme')
    expect(document.documentElement.dataset.dlTheme).toBe('brand-theme')
    expect(document.documentElement.style.getPropertyValue('--dl-accent')).toBe('#345678')

    theme.clearThemeOverride()
    expect(theme.activeTheme.value).toBe('white')
    expect(document.documentElement.style.getPropertyValue('--dl-accent')).toBe('')
    cleanup()
  })
})

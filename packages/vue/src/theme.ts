import {
  computed,
  inject,
  readonly,
  ref,
  type App,
  type ComputedRef,
  type InjectionKey,
  type Ref,
} from 'vue'

export type DlThemeMode = 'system' | 'light' | 'dark'
export type DlResolvedThemeMode = Exclude<DlThemeMode, 'system'>
export type DlThemeColorScheme = 'light' | 'dark'
export type DlThemeTokens = Partial<Record<`--${string}`, string>>

export interface DlThemeDefinition {
  name: string
  label?: string
  colorScheme: DlThemeColorScheme
  base?: string
  previewColors?: readonly string[]
  tokens?: DlThemeTokens
}

export type DlThemeTarget = HTMLElement | string | (() => HTMLElement | null | undefined)

export interface DlThemeOptions {
  mode?: DlThemeMode
  lightTheme?: string
  darkTheme?: string
  themes?: DlThemeDefinition[]
  target?: DlThemeTarget
  storageKey?: string | false
}

export interface DlThemeModeThemes {
  light?: string
  dark?: string
}

export interface DlThemeManager {
  install: (app: App) => void
  mode: Readonly<Ref<DlThemeMode>>
  systemMode: Readonly<Ref<DlResolvedThemeMode>>
  resolvedMode: ComputedRef<DlResolvedThemeMode>
  lightTheme: Readonly<Ref<string>>
  darkTheme: Readonly<Ref<string>>
  themeOverride: Readonly<Ref<string | undefined>>
  previewTheme: Readonly<Ref<string | undefined>>
  activeTheme: ComputedRef<string>
  activeThemeDefinition: ComputedRef<DlThemeDefinition>
  themes: ComputedRef<DlThemeDefinition[]>
  setMode: (mode: DlThemeMode) => void
  setTheme: (name: string) => void
  setPreviewTheme: (name?: string | null) => void
  clearThemeOverride: () => void
  setModeThemes: (themes: DlThemeModeThemes) => void
  registerTheme: (theme: DlThemeDefinition) => DlThemeManager
  unregisterTheme: (name: string) => boolean
  apply: () => void
  destroy: () => void
}

export const dlThemePresets: readonly DlThemeDefinition[] = Object.freeze([
  Object.freeze({
    name: 'white', label: 'White', colorScheme: 'light' as const,
    previewColors: Object.freeze(['#f7f8fa', '#ffffff', '#265d97', '#17643e', '#145f76', '#74408b']),
  }),
  Object.freeze({
    name: 'black', label: 'Black', colorScheme: 'dark' as const,
    previewColors: Object.freeze(['#161b22', '#222a35', '#9fc8fa', '#96d7af', '#8ed2e9', '#d7afef']),
  }),
  Object.freeze({
    name: 'forest', label: 'Dragon Forest', colorScheme: 'dark' as const, base: 'black',
    previewColors: Object.freeze(['#17201d', '#222f2a', '#a1d6b6', '#c7ddcf', '#82bcac', '#ece3b2']),
    tokens: Object.freeze({
      '--dl-night': '#17201d',
      '--dl-night-soft': '#1c2823',
      '--dl-surface': '#222f2a',
      '--dl-surface-hover': '#303f37',
      '--dl-text': '#e5eee8',
      '--dl-text-muted': '#c0cec4',
      '--dl-text-faint': '#a6b7ad',
      '--dl-border': '#47584d',
      '--dl-border-strong': '#758d7c',
      '--dl-accent': '#a1d6b6',
      '--dl-primary-hover': '#bce7cc',
      '--dl-accent-contrast': '#182b20',
      '--dl-accent-surface': '#2c4436',
      '--dl-accent-surface-hover': '#354f3f',
      '--dl-accent-border': '#658c73',
      '--dragon-green': '#a1d6b6',
    }),
  }),
  Object.freeze({
    name: 'dragon-liquid', label: '龍琉', colorScheme: 'dark' as const, base: 'black',
    previewColors: Object.freeze(['#19221e', '#27352d', '#efc373', '#a4c9af', '#d3ae78', '#d7c7a1']),
    tokens: Object.freeze({
      '--dl-night': '#19221e',
      '--dl-night-soft': '#212c25',
      '--dl-surface': '#27352d',
      '--dl-surface-hover': '#35443a',
      '--dl-text': '#f1f0e8',
      '--dl-text-muted': '#d0d2c5',
      '--dl-text-faint': '#b3b9a9',
      '--dl-border': '#4c5c50',
      '--dl-border-strong': '#879381',
      '--dl-accent': '#efc373',
      '--dl-primary-hover': '#f7d899',
      '--dl-accent-contrast': '#2c2111',
      '--dl-accent-surface': '#423d2c',
      '--dl-accent-surface-hover': '#514833',
      '--dl-accent-border': '#97825b',
      '--dragon-orange': '#efc373',
      '--dragon-green': '#a4c9af',
    }),
  }),
])

const builtinThemeNames = new Set(dlThemePresets.map(theme => theme.name))

export const dlThemeKey: InjectionKey<DlThemeManager> = Symbol('dragon-liquid-theme')

function cloneTheme(theme: DlThemeDefinition): DlThemeDefinition {
  return { ...theme, previewColors: theme.previewColors ? [...theme.previewColors] : undefined, tokens: theme.tokens ? { ...theme.tokens } : undefined }
}

function validateThemeName(name: string) {
  if (!/^[a-z][a-z0-9-]*$/i.test(name)) throw new Error(`Invalid Dragon Liquid theme name: ${name}`)
}

function validateTheme(theme: DlThemeDefinition) {
  validateThemeName(theme.name)
  if (theme.base) validateThemeName(theme.base)
  for (const token of Object.keys(theme.tokens ?? {})) {
    if (!token.startsWith('--')) throw new Error(`Theme token must be a CSS custom property: ${token}`)
  }
}

function getInitialSystemMode(): DlResolvedThemeMode {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function resolveTarget(target?: DlThemeTarget): HTMLElement | undefined {
  if (typeof document === 'undefined') return undefined
  if (!target) return document.documentElement
  if (typeof target === 'function') return target() ?? undefined
  if (typeof target === 'string') return document.querySelector<HTMLElement>(target) ?? undefined
  return target
}

type PersistedThemePreference = {
  mode?: DlThemeMode
  themeOverride?: string
}

export function createDlTheme(options: DlThemeOptions = {}): DlThemeManager {
  const registry = new Map<string, DlThemeDefinition>()
  for (const preset of dlThemePresets) registry.set(preset.name, cloneTheme(preset))
  for (const theme of options.themes ?? []) {
    validateTheme(theme)
    registry.set(theme.name, cloneTheme(theme))
  }

  const initialMode = ref<DlThemeMode>(options.mode ?? 'system')
  const currentSystemMode = ref<DlResolvedThemeMode>(getInitialSystemMode())
  const currentLightTheme = ref(options.lightTheme ?? 'white')
  const currentDarkTheme = ref(options.darkTheme ?? 'black')
  const currentOverride = ref<string>()
  const currentPreview = ref<string>()
  const revision = ref(0)
  const storageKey = options.storageKey === undefined ? false : options.storageKey
  let mediaQuery: MediaQueryList | undefined
  let appliedTarget: HTMLElement | undefined
  let appliedTokens = new Set<string>()
  let started = false

  function getTheme(name: string): DlThemeDefinition | undefined {
    revision.value
    return registry.get(name)
  }

  function assertTheme(name: string) {
    if (!registry.has(name)) throw new Error(`Unknown Dragon Liquid theme: ${name}`)
  }

  assertTheme(currentLightTheme.value)
  assertTheme(currentDarkTheme.value)

  if (storageKey && typeof window !== 'undefined') {
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? 'null') as PersistedThemePreference | null
      if (saved?.mode && ['system', 'light', 'dark'].includes(saved.mode)) initialMode.value = saved.mode
      if (saved?.themeOverride && registry.has(saved.themeOverride)) currentOverride.value = saved.themeOverride
    }
    catch {
      // Ignore unavailable storage and malformed values; theme application must remain deterministic.
    }
  }

  const resolvedMode = computed<DlResolvedThemeMode>(() => initialMode.value === 'system' ? currentSystemMode.value : initialMode.value)
  const activeTheme = computed(() => currentPreview.value ?? currentOverride.value ?? (resolvedMode.value === 'light' ? currentLightTheme.value : currentDarkTheme.value))
  const activeThemeDefinition = computed(() => getTheme(activeTheme.value) ?? getTheme(resolvedMode.value === 'light' ? 'white' : 'black')!)
  const themes = computed(() => {
    revision.value
    return [...registry.values()].map(cloneTheme)
  })

  function resolveThemeChain(theme: DlThemeDefinition) {
    const chain: DlThemeDefinition[] = []
    const visited = new Set<string>()
    let current: DlThemeDefinition | undefined = theme
    while (current) {
      if (visited.has(current.name)) throw new Error(`Circular Dragon Liquid theme base: ${current.name}`)
      visited.add(current.name)
      chain.unshift(current)
      current = current.base ? getTheme(current.base) : undefined
    }
    return chain
  }

  function persist() {
    if (!storageKey || typeof window === 'undefined') return
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({
        mode: initialMode.value,
        themeOverride: currentOverride.value,
      } satisfies PersistedThemePreference))
    }
    catch {
      // Storage is optional and must never prevent a theme change.
    }
  }

  function apply() {
    const target = resolveTarget(options.target)
    if (!target) return
    if (appliedTarget && appliedTarget !== target) {
      for (const token of appliedTokens) appliedTarget.style.removeProperty(token)
      delete appliedTarget.dataset.dlTheme
      delete appliedTarget.dataset.dlThemeBase
      delete appliedTarget.dataset.dlThemeMode
      delete appliedTarget.dataset.dlColorMode
      appliedTokens = new Set()
    }

    const theme = activeThemeDefinition.value
    const chain = resolveThemeChain(theme)
    const base = chain.find(item => item.name === 'white' || item.name === 'black')?.name
      ?? (theme.colorScheme === 'dark' ? 'black' : 'white')
    const tokens = Object.assign({}, ...chain.map(item => item.tokens ?? {})) as DlThemeTokens

    for (const token of appliedTokens) target.style.removeProperty(token)
    appliedTokens = new Set(Object.keys(tokens))
    for (const [token, value] of Object.entries(tokens)) {
      if (value !== undefined) target.style.setProperty(token, value)
    }

    target.dataset.dlTheme = theme.name
    target.dataset.dlThemeBase = base
    target.dataset.dlThemeMode = initialMode.value
    target.dataset.dlColorMode = theme.colorScheme
    target.style.colorScheme = theme.colorScheme
    appliedTarget = target

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('dl-theme-change', {
        detail: {
          mode: initialMode.value,
          systemMode: currentSystemMode.value,
          theme: theme.name,
          colorScheme: theme.colorScheme,
        },
      }))
    }
  }

  function start() {
    if (started) return
    started = true
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      currentSystemMode.value = mediaQuery.matches ? 'dark' : 'light'
      mediaQuery.addEventListener?.('change', handleSystemModeChange)
    }
    apply()
  }

  function handleSystemModeChange(event: MediaQueryListEvent) {
    currentSystemMode.value = event.matches ? 'dark' : 'light'
    if (initialMode.value === 'system' && !currentOverride.value) apply()
  }

  const manager: DlThemeManager = {
    install(app) {
      app.provide(dlThemeKey, manager)
      start()
    },
    mode: readonly(initialMode),
    systemMode: readonly(currentSystemMode),
    resolvedMode,
    lightTheme: readonly(currentLightTheme),
    darkTheme: readonly(currentDarkTheme),
    themeOverride: readonly(currentOverride),
    previewTheme: readonly(currentPreview),
    activeTheme,
    activeThemeDefinition,
    themes,
    setMode(mode) {
      currentPreview.value = undefined
      initialMode.value = mode
      currentOverride.value = undefined
      persist()
      apply()
    },
    setTheme(name) {
      assertTheme(name)
      currentPreview.value = undefined
      currentOverride.value = name
      persist()
      apply()
    },
    setPreviewTheme(name) {
      if (name != null) assertTheme(name)
      currentPreview.value = name ?? undefined
      apply()
    },
    clearThemeOverride() {
      currentPreview.value = undefined
      currentOverride.value = undefined
      persist()
      apply()
    },
    setModeThemes(nextThemes) {
      if (nextThemes.light) {
        assertTheme(nextThemes.light)
        currentLightTheme.value = nextThemes.light
      }
      if (nextThemes.dark) {
        assertTheme(nextThemes.dark)
        currentDarkTheme.value = nextThemes.dark
      }
      apply()
    },
    registerTheme(theme) {
      validateTheme(theme)
      if (builtinThemeNames.has(theme.name)) throw new Error(`Built-in Dragon Liquid theme cannot be replaced: ${theme.name}`)
      if (theme.base) assertTheme(theme.base)
      registry.set(theme.name, cloneTheme(theme))
      revision.value += 1
      if (activeTheme.value === theme.name) apply()
      return manager
    },
    unregisterTheme(name) {
      if (builtinThemeNames.has(name)) return false
      const removed = registry.delete(name)
      if (!removed) return false
      revision.value += 1
      if (currentOverride.value === name) currentOverride.value = undefined
      if (currentPreview.value === name) currentPreview.value = undefined
      if (currentLightTheme.value === name) currentLightTheme.value = 'white'
      if (currentDarkTheme.value === name) currentDarkTheme.value = 'black'
      persist()
      apply()
      return true
    },
    apply,
    destroy() {
      if (currentPreview.value) { currentPreview.value = undefined; apply() }
      mediaQuery?.removeEventListener?.('change', handleSystemModeChange)
      mediaQuery = undefined
      started = false
    },
  }

  return manager
}

export function useDlTheme(): DlThemeManager {
  const theme = inject(dlThemeKey, undefined)
  if (!theme) throw new Error('useDlTheme() requires app.use(createDlTheme())')
  return theme
}

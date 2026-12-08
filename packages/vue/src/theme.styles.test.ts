import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function readStylesheet(relativePath: string) {
  const file = new URL(relativePath, import.meta.url)
  return readFileSync(file, 'utf8')
}

const themeCss = readStylesheet('./styles/shared.css')
const paletteCss = readStylesheet('../../shared-control/document-palette.css')

describe('Dragon Liquid document themes', () => {
  it('supports the system scheme and explicit light and dark subtrees', () => {
    expect(themeCss).toContain('--dl-color-scheme: light dark')
    expect(themeCss).toContain('[data-dl-theme-base="white"]')
    expect(themeCss).toContain('--dl-color-scheme: light;')
    expect(themeCss).toContain('[data-dl-theme-base="black"]')
    expect(themeCss).toContain('--dl-color-scheme: dark;')
    expect(paletteCss).toContain('@media (prefers-color-scheme: dark)')
    expect(paletteCss).toContain('--dl-palette-paper: #ffffff;')
    expect(paletteCss).toContain('--dl-palette-paper: #222a35;')
    expect(paletteCss).not.toContain('light-dark(')
    expect(themeCss).not.toContain('light-dark(')
  })

  it('uses solid paper and a separate foreground for filled primary actions', () => {
    expect(themeCss).toContain('--dl-dialog-background: var(--dl-surface-solid)')
    expect(themeCss).toContain('--dl-button-primary-text: var(--dl-accent-contrast)')
    expect(themeCss).not.toContain('gradient(')
    expect(paletteCss).not.toContain('gradient(')
  })
})

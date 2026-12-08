import { mount } from '@vue/test-utils'
import type { Component } from 'vue'
import { describe, expect, it } from 'vitest'
import { DlMdx } from '@dragon-liquid/dlmdx'
import { createDlMdxOfficialRegistry, dlMdxOfficialComponents } from './mdx'
import { createDlApiTesterPolicy } from './components/api-tester'

if (!Range.prototype.getClientRects) {
  Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: function* () {} }) as DOMRectList
}
if (!Range.prototype.getBoundingClientRect) Range.prototype.getBoundingClientRect = () => new DOMRect()
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

describe('DL Vue MarkdownX registry', () => {
  it('ships unique official definitions for public and MDX-native components', () => {
    expect(dlMdxOfficialComponents).toHaveLength(104)
    expect(new Set(dlMdxOfficialComponents.map(item => item.name)).size).toBe(dlMdxOfficialComponents.length)
    expect(dlMdxOfficialComponents.filter(item => item.maturity === 'alpha').length).toBeGreaterThan(10)
    expect(dlMdxOfficialComponents.every(item => item.component || item.render)).toBe(true)
  })

  it('only uses declared component props in official defaults', () => {
    const invalidDefaults = dlMdxOfficialComponents.flatMap((definition) => {
      if (!definition.component || !definition.defaultProps) return []
      const declaredProps = (definition.component as Component & { props?: string[] | Record<string, unknown> }).props
      const propNames = new Set(Array.isArray(declaredProps) ? declaredProps : Object.keys(declaredProps ?? {}))
      const invalid = Object.keys(definition.defaultProps).filter(name => !propNames.has(name))
      return invalid.map(name => `${definition.name}.${name}`)
    })

    expect(invalidDefaults).toEqual([])
  })

  it('renders wrapped text with configurable Highlight effects', () => {
    const registry = createDlMdxOfficialRegistry()
    const source = [
      '+++component:Highlight',
      'variant = "breathing"',
      'color = "#ffcc66"',
      'colorEnd = "#68e1ff"',
      'colors = ["#ff5f6d", "#68e1ff", "#a78bfa"]',
      'speed = 1.8',
      '+++slot:default',
      '第一行高亮',
      '第二行仍然换行',
      '+++endslot',
      '+++end',
    ].join('\n')
    const wrapper = mount(DlMdx, {
      global: { plugins: [registry] },
      props: { modelValue: source, mode: 'preview', debounce: 0 },
    })

    const highlight = wrapper.get('.dl-mdx-highlight')
    expect(highlight.attributes('data-variant')).toBe('breathing')
    expect(highlight.element.textContent).toBe('第一行高亮\n第二行仍然换行')
    expect(highlight.attributes('style')).toContain('--dl-highlight-color: #ffcc66')
    expect(highlight.attributes('style')).toContain('--dl-highlight-speed: 1.8s')
  })

  it('uses the host policy for an API tester rendered in MarkdownX', () => {
    const registry = createDlMdxOfficialRegistry()
    const policy = createDlApiTesterPolicy({ enabled: () => false })
    const source = '+++component:ApiTester\n+++end'
    const wrapper = mount(DlMdx, {
      global: { plugins: [registry, policy] },
      props: { modelValue: source, mode: 'preview', debounce: 0 },
    })

    expect(wrapper.get('.dl-api-tester__hint').text()).toContain('当前页面不执行 API 请求')
    expect(wrapper.find('.dl-api-tester__request button[disabled]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('resolves all official component blocks without unsafe fallbacks', () => {
    const registry = createDlMdxOfficialRegistry()
    const source = dlMdxOfficialComponents.map(item => `+++component:${item.name}\n+++end`).join('\n\n')
    const wrapper = mount(DlMdx, {
      global: { plugins: [registry] },
      props: { modelValue: source, mode: 'preview', debounce: 0, taskInteractive: false },
    })

    expect(wrapper.findAll('.dl-mdx__component-block')).toHaveLength(dlMdxOfficialComponents.length)
    expect(wrapper.findAll('.dl-mdx__unknown-component')).toHaveLength(0)
  })
})

import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'
import DlMdx from './DlMdx.vue'
import { createDlMdxComponentSnippet, createDlMdxRegistry, defineDlMdxComponent } from './dl-mdx.registry'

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

describe('MarkdownX component registry', () => {
  it('registers aliases, supports replacement and remains chainable', () => {
    const first = defineDlMdxComponent({ name: 'Notice', component: defineComponent(() => () => h('p', 'first')) })
    const second = defineDlMdxComponent({ name: 'Notice', aliases: ['Callout'], component: defineComponent(() => () => h('p', 'second')) })
    const registry = createDlMdxRegistry([first])

    expect(registry.resolve('DlNotice')).toBeDefined()
    expect(registry.register(second)).toBe(registry)
    expect(registry.resolve('callout')?.aliases).toEqual(['Callout'])
    expect(registry.entries()).toHaveLength(1)
    expect(registry.unregister('notice')).toBe(true)
    expect(registry.resolve('Callout')).toBeUndefined()
  })

  it('generates insertion code only for real insertable definitions', () => {
    const component = defineComponent(() => () => h('p', 'notice'))
    const notice = defineDlMdxComponent({
      name: 'Notice',
      component,
      defaultProps: { tone: 'accent', count: 2, options: ['one', 'two'] },
    })
    const internal = defineDlMdxComponent({ name: 'InternalOnly', component, insertable: false })

    expect(createDlMdxComponentSnippet(notice)).toBe([
      '+++component:Notice',
      'tone = "accent"',
      'count = 2',
      'options = ["one","two"]',
      '+++end',
    ].join('\n'))
    expect(createDlMdxComponentSnippet(internal)).toBeUndefined()
  })

  it('renders globally registered components and lets local slots override them', () => {
    const registry = createDlMdxRegistry([
      defineDlMdxComponent({
        name: 'Notice',
        component: defineComponent({
          props: { tone: String },
          setup: props => () => h('p', { 'data-tone': props.tone }, '全局定义'),
        }),
      }),
    ])
    const source = '+++component:Notice\ntone = "accent"\nstyle = "display:none"\n+++end'
    const global = mount(DlMdx, { global: { plugins: [registry] }, props: { modelValue: source, mode: 'preview', debounce: 0 } })
    expect(global.get('[data-tone="accent"]').text()).toBe('全局定义')
    expect(global.get('[data-tone="accent"]').attributes('style')).toBeUndefined()

    const local = mount(DlMdx, {
      global: { plugins: [registry] },
      props: { modelValue: source, mode: 'preview', debounce: 0 },
      slots: { 'component-notice': () => h('p', '局部插槽') },
    })
    expect(local.text()).toContain('局部插槽')
    expect(local.text()).not.toContain('全局定义')
  })

  it('passes an editable default MDX slot through the component content prop', () => {
    const registry = createDlMdxRegistry([
      defineDlMdxComponent({
        name: 'JournalTodo',
        component: defineComponent({
          props: { contentMdx: String },
          setup: props => () => h('pre', { 'data-journal-content': '' }, props.contentMdx),
        }),
        contentProp: 'contentMdx',
      }),
    ])
    const source = '+++component:JournalTodo\n+++slot:default\n## 可编辑 TODO\n\n正文 **保留 MDX**\n+++endslot\n+++end'
    const wrapper = mount(DlMdx, { global: { plugins: [registry] }, props: { modelValue: source, mode: 'preview', debounce: 0 } })

    expect(wrapper.get('[data-journal-content]').text()).toContain('## 可编辑 TODO')
    expect(wrapper.get('[data-journal-content]').text()).toContain('正文 **保留 MDX**')
  })
})

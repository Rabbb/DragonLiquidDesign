import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import DlAccordionMenu from './DlAccordionMenu.vue'
import type { DlAccordionMenuItem, DlAccordionMenuLink } from './accordion-menu.types'

const home: DlAccordionMenuLink = { id: 'home', label: '文档中心', href: '#home' }
const documents: DlAccordionMenuLink = { id: 'documents', label: '文档管理', href: '#documents' }
const drafts: DlAccordionMenuLink = { id: 'drafts', label: '我的草稿', href: '#drafts' }
const users: DlAccordionMenuLink = { id: 'users', label: '账号管理', href: '#users' }
const items: readonly DlAccordionMenuItem[] = [
  home,
  { id: 'workspace', label: '文档工作区', children: [documents, drafts] },
  { id: 'system', label: '系统配置', children: [users] },
]
const groupToggles = '[data-slot="accordion-menu-group-toggle"]'
const groupPanel = '[data-slot="accordion-menu-group-panel"]'
const searchBox = 'input[type="search"]'

afterEach(() => {
  vi.unstubAllGlobals()
  window.history.replaceState(null, '', window.location.pathname)
})

describe('DlAccordionMenu', () => {
  it('toggles only one group and marks the active child link', async () => {
    const wrapper = mount(DlAccordionMenu, { props: { items, activeId: users.id } })
    const [workspace, system] = wrapper.findAll(groupToggles)
    const chevron = workspace!.get('svg')
    expect(chevron.attributes('aria-hidden')).toBe('true')
    expect(chevron.get('path').attributes('stroke')).toBe('currentColor')
    expect(workspace!.text()).toBe('文档工作区')
    expect(workspace!.attributes('aria-expanded')).toBe('false')
    await workspace!.trigger('click')
    expect(workspace!.attributes('aria-expanded')).toBe('true')
    expect(workspace!.get('svg').element).toBe(chevron.element)
    await system!.trigger('click')
    expect(workspace!.attributes('aria-expanded')).toBe('false')
    expect(system!.attributes('aria-expanded')).toBe('true')
    expect(wrapper.get('a[href="#users"]').attributes('aria-current')).toBe('page')
    await system!.trigger('click')
    expect(system!.attributes('aria-expanded')).toBe('false')
    expect(wrapper.emitted('update:expanded')).toEqual([['workspace'], ['system'], [null]])
    wrapper.unmount()
  })

  it('assigns different controls IDs to menus in the same app', () => {
    const wrapper = mount(defineComponent({
      setup: () => () => h('div', [h(DlAccordionMenu, { items }), h(DlAccordionMenu, { items })]),
    }))
    const controls = wrapper.findAll(groupToggles).map(toggle => toggle.attributes('aria-controls'))
    const ids = wrapper.findAll(groupPanel).map(panel => panel.attributes('id'))
    expect(new Set(controls).size).toBe(4)
    expect(controls).toEqual(ids)
    wrapper.unmount()
  })

  it('filters by group and child labels and searches across groups without changing expansion', async () => {
    const props = { items, expanded: 'system', managed: true }
    const wrapper = mount(DlAccordionMenu, { props })
    const input = wrapper.get(searchBox)
    await input.setValue(' 文档工作区 ')
    expect(wrapper.findAll(groupToggles)).toHaveLength(1)
    expect(wrapper.get('a[href="#drafts"]').isVisible()).toBe(true)
    await input.setValue('管理')
    expect(wrapper.findAll(groupToggles).map(toggle => toggle.attributes('aria-expanded'))).toEqual(['true', 'true'])
    expect(wrapper.find('a[href="#drafts"]').exists()).toBe(false)
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('select')).toEqual([[documents]])
    await input.setValue('没有结果')
    expect(wrapper.get('[data-slot="accordion-menu-empty"]').text()).toBe('没有匹配的菜单')
    await wrapper.get('button[aria-label="清空菜单搜索"]').trigger('click')
    expect(wrapper.findAll(groupToggles).map(toggle => toggle.attributes('aria-expanded'))).toEqual(['false', 'true'])
    expect(wrapper.emitted('update:expanded')).toBeUndefined()
    expect(wrapper.emitted('update:query')?.at(-1)).toEqual([''])
    wrapper.unmount()
  })

  it('intercepts an ordinary link only in managed mode and preserves modified clicks', async () => {
    const wrapper = mount(DlAccordionMenu, { props: { items, managed: true } })
    const link = wrapper.get('a[href="#home"]').element
    const ordinary = new MouseEvent('click', { bubbles: true, cancelable: true })
    link.dispatchEvent(ordinary)
    expect(ordinary.defaultPrevented).toBe(true)
    const modified = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true })
    link.dispatchEvent(modified)
    expect(modified.defaultPrevented).toBe(false)
    expect(wrapper.emitted('select')).toEqual([[home]])
    await wrapper.setProps({ managed: false })
    const unmanaged = new MouseEvent('click', { bubbles: true, cancelable: true })
    link.dispatchEvent(unmanaged)
    expect(unmanaged.defaultPrevented).toBe(false)
    wrapper.unmount()
  })

  it('selects a collapsed submenu item and focuses search after expanding', async () => {
    vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
    const props = { items, collapsed: true, activeId: 'users', query: '无结果', managed: true }
    const wrapper = mount(DlAccordionMenu, { props, attachTo: document.body })
    const group = wrapper.get('button[aria-label="系统配置"]')
    expect(group.attributes('data-active')).toBe('true')
    expect(wrapper.get('a[aria-label="文档中心"]').attributes('href')).toBe('#home')
    expect(wrapper.find(searchBox).exists()).toBe(false)
    await group.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    const menuItem = document.body.querySelector<HTMLElement>('[role="menuitem"]')
    expect(menuItem?.textContent).toBe('账号管理')
    menuItem!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await flushPromises()
    expect(wrapper.emitted('select')).toEqual([[users]])
    await wrapper.get('button[aria-label="展开菜单搜索"]').trigger('click')
    expect(wrapper.emitted('expand')).toEqual([[]])
    await wrapper.setProps({ collapsed: false })
    expect(document.activeElement).toBe(wrapper.get(searchBox).element)
    wrapper.unmount()
  })
})

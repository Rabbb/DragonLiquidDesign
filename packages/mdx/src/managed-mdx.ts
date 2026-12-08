import { createDlManagedComponent } from '../../shared-control/component-behavior'
import DlMdxView from './components/DlMdx.vue'

export const DlMdx = createDlManagedComponent(DlMdxView, {
  name: 'DlMdx',
  domEvents: ['focus', 'blur', 'input', 'change', 'keydown', 'keyup'],
  methods: {
    setMode: (context, mode: 'edit' | 'preview' | 'split') => context.set('mode', mode),
    setSource: (context, source: string) => context.set('modelValue', source),
    openRuntimeEnvironment(context) {
      const inner = context.inner as { openRuntimeEnvironment?: () => boolean } | null
      return inner?.openRuntimeEnvironment?.()
    },
  },
  methodDefinitions: [
    { name: 'setMode', description: '切换编辑、预览或分栏模式。', signature: "(mode: 'edit' | 'preview' | 'split')", returns: 'boolean' },
    { name: 'setSource', description: '替换 MarkdownX 文档源。', signature: '(source: string)', returns: 'boolean' },
    { name: 'openRuntimeEnvironment', description: '打开当前文档的 DLENV 变量与开放方法页面。', signature: '()', returns: 'boolean' },
  ],
})
export const DlMarkdownX = DlMdx

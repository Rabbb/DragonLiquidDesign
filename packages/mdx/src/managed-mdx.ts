import { createDlManagedComponent } from '../../shared-control/component-behavior'
import DlMdxView from './components/DlMdx.vue'
import type { DlMdxMode } from './components/dl-mdx.types';

export const DlMdx = createDlManagedComponent(DlMdxView, {
  name: 'DlMdx',
  domEvents: ['focus', 'blur', 'input', 'change', 'keydown', 'keyup'],
  methods: {
    setMode: (context, mode: DlMdxMode) => context.set('mode', mode),
    setSource: (context, source: string) => context.set('modelValue', source),
    openOutline(context) {
      const inner = context.inner as InstanceType<typeof DlMdxView> | null;
      return inner?.openOutline();
    },
    toggleOutline(context) {
      const inner = context.inner as InstanceType<typeof DlMdxView> | null;
      return inner?.toggleOutline();
    },
    expandAll(context) {
      const inner = context.inner as InstanceType<typeof DlMdxView> | null;
      return inner?.expandAll();
    },
    collapseAll(context) {
      const inner = context.inner as InstanceType<typeof DlMdxView> | null;
      return inner?.collapseAll();
    },
    openRuntimeEnvironment(context) {
      const inner = context.inner as { openRuntimeEnvironment?: () => boolean } | null
      return inner?.openRuntimeEnvironment?.()
    },
  },
  methodDefinitions: [
    { name: 'setMode', description: '切换编辑、预览、分栏或即时编辑模式。', signature: '(mode: DlMdxMode)', returns: 'boolean' },
    { name: 'setSource', description: '替换 MarkdownX 文档源。', signature: '(source: string)', returns: 'boolean' },
    { name: 'openOutline', description: '打开当前文档的大纲。', signature: '()', returns: 'boolean' },
    { name: 'toggleOutline', description: '切换当前文档大纲的显示状态。', signature: '()', returns: 'boolean' },
    { name: 'expandAll', description: '展开当前文档的大纲和代码块。', signature: '()', returns: 'boolean' },
    { name: 'collapseAll', description: '折叠当前文档的大纲和代码块。', signature: '()', returns: 'boolean' },
    { name: 'openRuntimeEnvironment', description: '打开当前文档的 DLENV 变量与开放方法页面。', signature: '()', returns: 'boolean' },
  ],
})
export const DlMarkdownX = DlMdx

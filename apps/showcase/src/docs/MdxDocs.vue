<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { DlMdx, getDlMdxRustCoreStatus, useDlMdxSecurityPolicy, type DlMdxComponentCategory } from '@dragon-liquid/dlmdx'
import { dlMdxOfficialComponents } from '@dragon-liquid/vue/mdx'
import DocExampleShell from '../components/DocExampleShell.vue'
import { vueSfc } from './exampleCode'

const props = defineProps<{ scenario: string }>()
const installedSecurity = useDlMdxSecurityPolicy()
const securityStatus = installedSecurity?.status()
const rustCoreStatus = getDlMdxRustCoreStatus()

const writingSource = ref([
  '# 《葬送的芙莉莲》资料草稿',
  '',
  '> 勇者一行结束旅程以后，时间仍在向前。',
  '',
  '## 整理进度',
  '',
  '- [x] 基础资料',
  '- [ ] 补充角色关系',
  '- [ ] 校对剧集标题',
  '',
  '使用 **粗体** 标记关键信息，用 `inline code` 记录原始字段名。',
].join('\n'))

const archiveSource = ref([
  '# 星海档案 · 作品条目',
  '',
  '## 基本信息',
  '',
  '| 字段 | 内容 | 完整度 |',
  '| :--- | :--- | ---: |',
  '| 原名 | フリーレン | 100% |',
  '| 类型 | 奇幻 / 公路 / 治愈 | 90% |',
  '| 状态 | 连载中 | 100% |',
  '',
  '> **编辑注记** 这不是传统的冒险开端，而是一段发生在冒险结束后的旅程。',
  '',
  '### 发布检查',
  '',
  '1. 核对官方译名',
  '2. 检查封面授权',
  '3. 关联季度与制作公司',
  '',
  '```ts',
  'type ArchiveState = "draft" | "published"',
  'const state: ArchiveState = "draft"',
  '```',
].join('\n'))

const htmlPasteSource = ref([
  '# HTML 富文本粘贴',
  '',
  '从网页、邮件或办公文档复制内容，然后直接粘贴到左侧编辑区。',
  '',
  '- 标题、段落、显式换行、列表与表格会转成 MDX',
  '- 图片交给 attachmentAdapter 持久化后再写入正文',
].join('\n'))

const syntaxSource = ref([
  '# 编程代码高亮',
  '',
  '编辑区识别代码域，预览区由 Rust/WASM 输出安全的词法 token。',
  '',
  '```ts',
  'interface Task { title: string; done: boolean }',
  'const active = tasks.filter(task => !task.done)',
  '```',
  '',
  '```rust',
  'pub fn completed(total: usize) -> bool {',
  '    total > 0 // source remains text',
  '}',
  '```',
  '',
  '```sql',
  'SELECT id, title FROM todo WHERE completed = false;',
  '```',
].join('\n'))

const componentSource = ref([
  '# 可扩展的发布说明',
  '',
  '正文仍然使用普通 Markdown。',
  '',
  '+++component:Callout',
  'id = "release-notice"',
  'tone = "accent"',
  'title = "先行预览"',
  '+++slot:default',
  '## 插槽也是正式 MDX',
  '',
  '- 可直接编辑',
  '- 由组件决定如何渲染',
  '+++endslot',
  '+++end',
  '',
  '组件块之后可以继续书写，不会中断文档流。',
].join('\n'))

const unsafeSource = ref([
  '# 不受信任内容预览',
  '',
  '[相对站内链接](/anime/42) 可以继续使用。',
  '',
  '[外部链接](https://example.com) 会按当前策略阻止。',
  '',
  '[脚本链接](javascript:alert(1)) 永远不会成为可点击链接。',
  '',
  '![内嵌数据图片](data:text/html;base64,PHNjcmlwdD4=)',
  '',
  '<' + 'script>window.archiveCompromised = true<' + '/script>',
].join('\n'))

const securitySource = ref([
  '# Rust/WASM 域名白名单',
  '',
  '[允许的文档链接](https://developer.mozilla.org/en-US/docs/WebAssembly)',
  '',
  '[未列入白名单的链接](https://example.com/private)',
  '',
  '[允许的 npm 包](https://registry.npmjs.org/@dragon-liquid/vue)',
  '',
  '[未允许的可执行文件](/packages/setup.exe)',
  '',
  '![允许的图片域名](https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=960&q=70)',
].join('\n'))

const officialScenarioCategories: Record<string, DlMdxComponentCategory> = {
  'official-foundation': 'foundation',
  'official-layout': 'layout',
  'official-form': 'form',
  'official-color': 'color',
  'official-dates': 'dates',
  'official-general': 'general',
}
const officialLabels: Record<DlMdxComponentCategory, string> = {
  foundation: '基础组件', layout: '布局组件', form: '表单组件', color: '色彩组件', dates: '日期时间组件', general: '通用组件',
}
const officialCategory = computed(() => officialScenarioCategories[props.scenario])
const generatedOfficialSource = computed(() => {
  const category = officialCategory.value
  if (!category) return ''
  const definitions = dlMdxOfficialComponents.filter(item => item.category === category)
  return [
    `# 官方注册 · ${officialLabels[category]}`,
    '',
    `当前分组包含 ${definitions.length} 个经过白名单约束的注册定义。`,
    '',
    ...definitions.flatMap(item => [
      `## ${item.name} · ${(item.maturity ?? 'stable').toUpperCase()}`,
      '',
      `+++component:${item.name}`,
      '+++end',
      '',
    ]),
  ].join('\n')
})
const officialSource = ref('')
watch(generatedOfficialSource, value => { officialSource.value = value }, { immediate: true })

function officialExampleCode(category: DlMdxComponentCategory) {
  return `// main.ts
import { createApp } from 'vue'
import { createDlMdxOfficialRegistry } from '@dragon-liquid/vue/mdx'
import App from './App.vue'

createApp(App)
  .use(createDlMdxOfficialRegistry())
  .mount('#app')

// App.vue
${vueSfc({
    importFrom: '@dragon-liquid/dlmdx',
    imports: ['DlMdx', 'type DlMdxComponentCategory'],
    script: `import { dlMdxOfficialComponents } from '@dragon-liquid/vue/mdx'\n\nconst category: DlMdxComponentCategory = '${category}'\nconst source = dlMdxOfficialComponents\n  .filter(item => item.category === category)\n  .map(item => \`## \${item.name}\\n\\n+++component:\${item.name}\\n+++end\`)\n  .join('\\n\\n')`,
    template: `  <DlMdx :model-value="source" mode="preview" readonly />`,
  })}`
}

const globalRegistryExample = `// main.ts
import { createApp, h } from 'vue'
import {
  DlCard,
} from '@dragon-liquid/vue'
import { defineDlMdxComponent } from '@dragon-liquid/dlmdx'
import { createDlMdxOfficialRegistry } from '@dragon-liquid/vue/mdx'
import App from './App.vue'

const mdxRegistry = createDlMdxOfficialRegistry([
  defineDlMdxComponent({
    name: 'Callout',
    aliases: ['Notice'],
    render: ({ props }) => h(DlCard, { padding: 'lg' }, () =>
      String(props.title ?? '全局提示卡'),
    ),
  }),
])

createApp(App).use(mdxRegistry).mount('#app')

// App.vue
${vueSfc({
  importFrom: '@dragon-liquid/dlmdx',
  imports: ['DlMdx'],
  script: `const document = [\n  '+++component:Callout',\n  'tone = "accent"',\n  'title = "先行预览"',\n  '+++end',\n].join('\\n')`,
  template: `  <DlMdx :model-value="document" mode="preview" />`,
})}`

const securityPolicyExample = `// main.ts
import { createApp } from 'vue'
import { createDlMdxSecurityPolicy } from '@dragon-liquid/dlmdx'
import App from './App.vue'

const mdxSecurity = createDlMdxSecurityPolicy({
  domains: {
    links: ['developer.mozilla.org', 'reka-ui.com'],
    images: ['images.unsplash.com', '*.githubusercontent.com'],
    files: ['download.example.com'],
  },
  fileExtensions: ['pdf', 'json', 'zip', 'tgz'],
  allowedProtocols: ['https'],
  allowRelative: true,
  allowMailto: false,
  allowTel: false,
  allowDataImages: false,
  allowBlobImages: false,
})

createApp(App)
  .use(mdxSecurity)
  .mount('#app')

// App.vue
${vueSfc({
  importFrom: '@dragon-liquid/dlmdx',
  imports: ['DlMdx'],
  script: `const document = [
  '[文档](https://developer.mozilla.org/en-US/docs/WebAssembly)',
  '![封面](https://images.unsplash.com/photo-1578632767115-351597cf2477)',
  '[资料包](https://download.example.com/archive.zip)',
].join('\\n\\n')`,
  template: `  <DlMdx :model-value="document" mode="preview" readonly />`,
})}`

const content = computed(() => {
  const category = officialCategory.value
  if (category) return {
    title: `官方注册 · ${officialLabels[category]}`,
    description: `该页面直接使用 main.ts 安装的官方注册表，按需展示 ${officialLabels[category]}，其中 Alpha 定义与稳定版遵循同一安全边界。`,
    code: officialExampleCode(category),
    tips: ['从 @dragon-liquid/vue/mdx 加载官方控件注册表。', '组件按场景分组展示，避免一次渲染全部定义造成页面卡顿。'],
  }
  return ({
  basic: {
    title: '全高双栏写作与安全组件库',
    description: '左右面板共享完整工作区高度；浮动组件库只列出当前可信注册表中可真实插入的定义，并支持连续插入。',
    code: `// main.ts
import { createApp } from 'vue'
import { createDlMdxOfficialRegistry } from '@dragon-liquid/vue/mdx'
import App from './App.vue'

createApp(App)
  .use(createDlMdxOfficialRegistry())
  .mount('#app')

// App.vue
${vueSfc({
      importFrom: '@dragon-liquid/dlmdx',
      imports: ['DlMdx'],
      script: `import { ref } from 'vue'\n\nconst source = ref([\n  '# 作品资料草稿',\n  '',\n  '> 在左侧编辑，右侧会安全地实时预览。',\n  '',\n  '- [ ] 补充角色关系',\n].join('\\n'))`,
      template: `  <DlMdx\n    v-model="source"\n    mode="split"\n    min-height="30rem"\n    aria-label="作品资料"\n  />`,
    })}`,
    tips: ['工具栏的 ◇ 只在安全注册表存在可插入定义时出现；未注册时不生成 Callout 等占位代码。', '选择组件后代码插入当前光标，焦点返回编辑器，组件库浮窗保持打开以便连续插入。', '分栏模式下右侧预览会占满工作区高度并独立滚动。', 'Ctrl/Cmd + B 与 Ctrl/Cmd + I 可直接操作当前选区。'],
  },
  'archive-document': {
    title: '发布后的内容档案',
    description: '只读预览支持标题锚点、引用、嵌套列表、任务、表格、围栏代码与安全链接，适合文章和作品资料。',
    code: vueSfc({
      importFrom: '@dragon-liquid/dlmdx',
      imports: ['DlMdx'],
      script: `const document = [\n  '# 星海档案',\n  '',\n  '| 字段 | 状态 |',\n  '| :--- | ---: |',\n  '| 标题 | 完成 |',\n  '',\n  '- [x] 已发布',\n].join('\\n')`,
      template: `  <DlMdx\n    :model-value="document"\n    mode="preview"\n    readonly\n    :show-toolbar="false"\n  />`,
    }),
    tips: ['预览由 Vue 节点构成，不使用 v-html。', '代码复制依赖现代 Clipboard API；不可用时给出失败状态，不回退到已废弃的 execCommand。'],
  },
  'component-blocks': {
    title: 'main.ts 全局组件注册',
    description: '网站在入口文件安装官方注册表并追加 Callout 业务定义，因此每个 DlMdx 实例无需重复声明同名插槽。',
    code: globalRegistryExample,
    tips: ['解析优先级为局部 component-* 插槽、全局注册表、最后才是安全占位。', '业务 render 只应在 main.ts 等可信源码中声明，Markdown 文档本身不能注入函数。'],
  },
  'safe-preview': {
    title: '面向外部内容的安全预览',
    description: '链接策略在渲染前过滤脚本协议、外部地址和 Data URL；原始 HTML 始终作为普通文本显示。',
    code: vueSfc({
      importFrom: '@dragon-liquid/dlmdx',
      imports: ['DlMdx', 'type DlMdxLinkPolicy'],
      script: `const policy: DlMdxLinkPolicy = {\n  allowExternal: false,\n  openExternal: true,\n  allowImages: true,\n  allowDataImages: false,\n}\n\nconst untrusted = '[站外链接](https://example.com)\\n\\n<' + 'script>alert(1)<' + '/script>'`,
      template: `  <DlMdx\n    :model-value="untrusted"\n    mode="preview"\n    readonly\n    :link-policy="policy"\n  />`,
    }),
    tips: ['javascript:、vbscript: 和非图片 Data URL 不会进入 DOM 链接属性。', '外部链接启用时自动附加 noopener noreferrer。'],
  },
  'html-paste': {
    title: 'HTML 富文本直接转换为 MDX',
    description: '编辑器优先读取剪贴板的 text/html，将常见语义结构转换为可维护的 MDX；图片通过宿主附件适配器上传，正文只保存返回的资源地址。',
    code: vueSfc({
      importFrom: '@dragon-liquid/dlmdx',
      imports: ['DlMdx', 'type DlMdxAttachmentAdapter'],
      script: `import { ref } from 'vue'

const source = ref('把网页内容粘贴到这里')
const attachmentAdapter: DlMdxAttachmentAdapter = {
  referenceMode: 'document-save',
  async upload({ blob, fileName }) {
    if (!blob) throw new Error('图片内容不可读取')
    const body = new FormData()
    body.append('file', blob, fileName)
    const response = await fetch('/api/mdx-files/attachments', { method: 'POST', body })
    const { data } = await response.json()
    return data
  },
  async list() {
    const response = await fetch('/api/mdx-files/attachments?documentType=page&documentId=current')
    return (await response.json()).data
  },
  async remove(attachment) {
    await fetch('/api/mdx-files/attachments/' + attachment.fileId, { method: 'DELETE' })
  },
}`,
      template: `  <DlMdx
    v-model="source"
    mode="split"
    :attachment-adapter="attachmentAdapter"
    @html-paste="result => console.log(result.failures)"
  />`,
    }),
    tips: ['识别 Word/WPS 的标题、粗斜体、下划线、背景标记和 mso-list 层级，并把合并单元格展开成规则表格。', '普通复制同时写入精确 MDX、Markdown、纯文本和语义 HTML；同一编辑器内粘贴优先恢复无损 MDX。', '提供 list/remove 后，工具栏会出现文档图片管理器，可插入、替换、下载和二次确认移除。', `referenceMode: 'document-save' 会把引用增减推迟到 MDX 保存成功后，适合带引用计数和暂存回收的后端。`, '脚本、iframe、对象标签和 javascript: URL 不会进入转换结果；单张图片失败不会丢失整段文字。'],
  },
  'syntax-highlight': {
    title: '编程代码与代码域高亮',
    description: '编辑器按围栏语言加载 CodeMirror 解析器并标识完整代码域；预览由 Rust/WASM 同步生成文本 token，不执行代码，也不注入 HTML。',
    code: vueSfc({
      importFrom: '@dragon-liquid/dlmdx',
      imports: ['DlMdx'],
      script: `const document = [
  '\`\`\`ts',
  'const answer: number = 42',
  '\`\`\`',
].join('\\n')`,
      template: `  <DlMdx :model-value="document" mode="split" />`,
    }),
    tips: ['内置识别 JavaScript/TypeScript、Python、Rust、C/C++/C#/Java、Go、Shell、PowerShell、SQL、JSON、YAML、CSS、HTML/Vue 等常用语言。', '未知语言保持原文并使用纯文本样式；复制按钮始终复制未经着色加工的源代码。', '预览只创建 Vue 文本节点和带固定类名的 span，不使用 v-html。'],
  },
  'rust-core': {
    title: 'Rust/WASM 同步解析核心',
    description: '纯 Markdown、MarkdownX 组件块及其可编辑插槽、文档统计、URL 协议识别和策略指纹由内嵌 Rust/WASM 核心完成；含白名单 HTML 的内容交给 DOM 安全适配层。',
    code: vueSfc({
      importFrom: '@dragon-liquid/dlmdx',
      imports: ['DlMdx', 'getDlMdxRustCoreStatus', 'parseDlMdx'],
      script: `const status = getDlMdxRustCoreStatus()\nconst document = '# Rust core\\n\\n- [x] synchronous WASM'\nconst stats = parseDlMdx(document).stats`,
      template: `  <section>\n    <code>{{ status.engine }} · ABI {{ status.abiVersion }}</code>\n    <DlMdx :model-value="document" mode="preview" readonly />\n    <output>{{ stats.blockCount }} blocks</output>\n  </section>`,
    }),
    tips: ['+++slot:default 与 +++endslot 之间保存原始 MDX，注册组件可通过 contentProp 接收并二次渲染。', '组件源码默认折叠为一行，点击折叠标记即可展开；fold-components=false 可关闭自动折叠。', 'density=compact 是默认的高信息密度渲染，comfortable 可恢复宽松长文排版。', 'WASM 字节码随组件包内嵌并同步初始化，不依赖运行时网络请求，也不会把 parseDlMdx 改成异步 API。', 'Rust crate 有独立单元测试；TypeScript 集成测试额外验证 ABI、内存释放、Unicode 锚点和重复解析。', 'HTML 不进入 Rust 字符串拼接渲染，仍由 DOMParser 转换为受限 Vue 节点，预览不使用 v-html。'],
  },
  'security-policy': {
    title: 'main.ts · Rust/WASM 域名白名单',
    description: '网站入口统一安装 URL 安全策略，分别约束普通链接、图片与文件来源；文件还必须同时命中允许的扩展名。',
    code: securityPolicyExample,
    tips: ['白名单被规范化后封存在闭包中，策略对象被冻结；Rust/WASM 核心持有完整性指纹，校验异常时所有受控 URL 默认拒绝。', 'WASM 无法抵抗拥有页面控制权的人替换整个前端程序；生产环境仍应同步配置服务端校验与 CSP。'],
  },
  }[props.scenario] ?? {} as { title: string; description: string; code: string; tips: string[] })
})
</script>

<template>
  <DocExampleShell v-bind="content">
    <div class="mdx-doc-demo">
      <DlMdx v-if="scenario === 'basic'" v-model="writingSource" show-mode-switch min-height="31rem" aria-label="作品资料草稿" />

      <DlMdx v-else-if="scenario === 'archive-document'" v-model="archiveSource" mode="split" min-height="31rem" />

      <DlMdx v-else-if="scenario === 'html-paste'" v-model="htmlPasteSource" mode="split" min-height="31rem" />

      <DlMdx v-else-if="scenario === 'syntax-highlight'" v-model="syntaxSource" mode="split" min-height="31rem" />

      <DlMdx v-else-if="scenario === 'component-blocks'" v-model="componentSource" mode="split" min-height="24rem" />

      <template v-else-if="scenario === 'rust-core'">
        <div class="mdx-security-status mdx-rust-status">
          <span><i /> {{ rustCoreStatus.engine.toUpperCase() }}</span>
          <b>ABI {{ rustCoreStatus.abiVersion }}</b>
          <code>{{ Math.round(rustCoreStatus.binarySize / 1024) }} KB · {{ rustCoreStatus.binaryFingerprint.slice(0, 12) }}</code>
        </div>
        <DlMdx v-model="archiveSource" mode="split" min-height="24rem" />
      </template>

      <DlMdx v-else-if="officialCategory" v-model="officialSource" mode="split" min-height="24rem" class="mdx-official-gallery" />

      <template v-else-if="scenario === 'security-policy'">
        <div class="mdx-security-status">
          <span><i /> RUST/WASM ACTIVE</span>
          <b>INTEGRITY {{ securityStatus?.integrity ? 'VERIFIED' : 'FAILED' }}</b>
          <code>{{ securityStatus?.fingerprint }}</code>
        </div>
        <DlMdx v-model="securitySource" mode="split" min-height="24rem" />
      </template>

      <DlMdx
        v-else
        v-model="unsafeSource"
        mode="split"
        :link-policy="{ allowExternal: false, allowImages: true, allowDataImages: false }"
        min-height="24rem"
      />
    </div>
  </DocExampleShell>
</template>

<style scoped>
.mdx-doc-demo { width: 100%; min-width: 0; }
.mdx-official-gallery :deep(.dl-mdx__component-block) { min-width: 0; padding: 14px; border: 1px solid rgba(255,255,255,.075); border-radius: 16px; background: rgba(255,255,255,.025); }
.mdx-security-status { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; padding: 12px 14px; border: 1px solid var(--dl-border); border-radius: 14px; background: var(--dl-surface-solid); color: var(--dl-text); font-size: 12px; letter-spacing: .08em; }
.mdx-security-status span { display: inline-flex; align-items: center; gap: 7px; font-weight: 800; }
.mdx-security-status i { width: 7px; height: 7px; border-radius: 999px; background: var(--dl-success); }
.mdx-security-status b { margin-left: auto; color: var(--dl-success); }
.mdx-security-status code { color: var(--dl-text-muted); }
@media (max-width: 640px) { .mdx-security-status { align-items: flex-start; flex-direction: column; } .mdx-security-status b { margin-left: 0; } }
</style>

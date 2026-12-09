<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { StateEffect } from '@codemirror/state';
import type { DlMdxSelection } from './dl-mdx.commands'
import { DL_MDX_CLIPBOARD_TYPE, writeDlMdxClipboard } from './dl-mdx.clipboard'
import { convertDlHtmlToMdx } from './dl-mdx.html'
import { findDlMdxComponentFoldRangeAtLine, findDlMdxComponentFoldRanges } from './dl-mdx.folding'
import { createDlMdxEditorTypography, createDlMdxLineNumbers } from './dl-mdx-editor-typography';
import { analyzeDlMdx, completeDlMdx, hoverDlMdx, type DlMdxLanguageOptions } from './dl-mdx.language'
import type { DlMdxRegistry } from './dl-mdx.registry'
import type { DlMdxAttachmentAdapter, DlMdxHtmlPasteResult } from './dl-mdx.types'
import { useDlMdxInlinePreview, type DlMdxInlinePreview } from './useDlMdxInlinePreview';

export type DlMdxEditorDocumentLanguage = 'mdx' | 'javascript' | 'typescript' | 'jsx' | 'json' | 'css' | 'scss';

const props = withDefaults(defineProps<{
  modelValue: string
  placeholder?: string
  readonly?: boolean
  disabled?: boolean
  lineWrapping?: boolean
  ariaLabel?: string
  documentLanguage?: DlMdxEditorDocumentLanguage
  foldComponents?: boolean
  foldCode?: boolean
  syncViewport?: boolean;
  inlinePreview?: DlMdxInlinePreview;
  registry?: DlMdxRegistry
  languageOptions?: DlMdxLanguageOptions
  attachmentAdapter?: DlMdxAttachmentAdapter
  htmlPaste?: boolean
  richCopy?: boolean
}>(), {
  placeholder: '开始书写 Markdown…',
  readonly: false,
  disabled: false,
  lineWrapping: true,
  documentLanguage: 'mdx',
  foldComponents: true,
  foldCode: true,
  syncViewport: false,
  registry: undefined,
  languageOptions: undefined,
  attachmentAdapter: undefined,
  htmlPaste: true,
  richCopy: true,
  ariaLabel: 'Markdown 编辑器',
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'selection-change': [selection: DlMdxSelection]
  'cursor-line-change': [line: number];
  'viewport-scroll': [];
  'editor-ready': [];
  command: [action: 'bold' | 'italic' | 'link' | 'format']
  error: [error: Error]
  'html-paste': [result: DlMdxHtmlPasteResult]
  'preview-request': []
}>()

const host = ref<HTMLElement>()
let view: import('@codemirror/view').EditorView | undefined
const { createExtension: createInlinePreview, widgets: inlineWidgets } = useDlMdxInlinePreview(() => props.inlinePreview);
let editable: import('@codemirror/state').Compartment | undefined
let wrapping: import('@codemirror/state').Compartment | undefined
let viewModule: typeof import('@codemirror/view') | undefined
let stateModule: typeof import('@codemirror/state') | undefined
let lintModule: typeof import('@codemirror/lint') | undefined
let languageModule: typeof import('@codemirror/language') | undefined
let markdownParser: import('@codemirror/language').Language['parser'] | undefined;
let disposed = false
let pendingSelection: DlMdxSelection | undefined
let pendingFocus = false
let syncingFromPreview = false;
let lastScrollTop = 0;
let programmaticScrollTop: number | undefined;

function createFoldMarker(open: boolean): HTMLElement {
  const marker = document.createElement('span')
  marker.title = 'Fold line'

  const namespace = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(namespace, 'svg')
  svg.setAttribute('width', '12')
  svg.setAttribute('height', '12')
  svg.setAttribute('viewBox', '0 0 16 16')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')

  const path = document.createElementNS(namespace, 'path')
  path.setAttribute('d', 'm4.5 6 3.5 3.5L11.5 6')
  path.setAttribute('stroke', 'currentColor')
  path.setAttribute('stroke-width', '1.6')
  path.setAttribute('stroke-linecap', 'round')
  path.setAttribute('stroke-linejoin', 'round')

  if (!open) {
    marker.title = 'Unfold line'
    path.setAttribute('transform', 'rotate(-90 8 8)')
  }

  svg.append(path)
  marker.append(svg)
  return marker
}

onMounted(async () => {
  try {
    const [commands, autocomplete, cssLanguage, javascriptLanguage, jsonLanguage, markdownModule, language, languageData, lint, highlight, loadedState, loadedView] = await Promise.all([
      import('@codemirror/commands'),
      import('@codemirror/autocomplete'),
      import('@codemirror/lang-css'),
      import('@codemirror/lang-javascript'),
      import('@codemirror/lang-json'),
      import('@codemirror/lang-markdown'),
      import('@codemirror/language'),
      import('@codemirror/language-data'),
      import('@codemirror/lint'),
      import('@lezer/highlight'),
      import('@codemirror/state'),
      import('@codemirror/view'),
    ])
    if (disposed || !host.value) return

    viewModule = loadedView
    stateModule = loadedState
    lintModule = lint
    languageModule = language
    markdownParser = markdownModule.markdownLanguage.parser;
    editable = new loadedState.Compartment()
    wrapping = new loadedState.Compartment()
    const dragonTheme = loadedView.EditorView.theme({
      '&': { height: '100%', minHeight: 'inherit', color: 'var(--dl-mdx-text)', backgroundColor: 'transparent', fontSize: '0.84rem' },
      '&.cm-focused': { outline: 'none' },
      '.cm-scroller': { minHeight: 'inherit', fontFamily: 'var(--dl-mdx-console-font)', lineHeight: '1.52', overscrollBehavior: 'auto' },
      '.cm-content': { padding: '0.72rem 0.6rem 2.5rem', caretColor: 'var(--dl-mdx-accent)' },
      '.cm-line': { padding: '0 0.4rem' },
      '.cm-gutters': {
        color: 'var(--dl-mdx-text-faint)',
        backgroundColor: 'color-mix(in srgb, var(--dl-mdx-night-soft) 84%, var(--dl-mdx-surface-solid))',
        borderRight: '1px solid var(--dl-mdx-border)',
      },
      '.cm-lineNumbers': { minWidth: '3.15rem' },
      '.cm-lineNumbers .cm-gutterElement': {
        boxSizing: 'border-box',
        minWidth: '3.15rem',
        padding: '0 .78rem 0 .55rem',
        fontVariantNumeric: 'tabular-nums',
      },
      '.cm-foldGutter .cm-gutterElement': { width: '1.65rem', padding: '0', textAlign: 'center' },
      '.cm-activeLine': { backgroundColor: 'var(--dl-mdx-accent-surface)' },
      '.cm-activeLineGutter': { color: 'var(--dl-mdx-accent-text)', backgroundColor: 'var(--dl-mdx-accent-surface)' },
      '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': { backgroundColor: 'var(--dl-mdx-accent-surface)' },
      '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--dl-mdx-accent)' },
      '.cm-foldGutter span': { color: 'var(--dl-mdx-accent)' },
      '.cm-foldGutter svg': { display: 'inline-block', verticalAlign: 'middle' },
      '.cm-foldPlaceholder': {
        margin: '0 .28rem',
        padding: '.12rem .42rem',
        border: '1px solid var(--dl-mdx-accent-border)',
        borderRadius: '999px',
        color: 'var(--dl-mdx-accent-text)',
        backgroundColor: 'var(--dl-mdx-accent-surface)',
        font: '700 .62rem/1.15 var(--dl-mdx-font-sans, sans-serif)',
        cursor: 'pointer',
      },
      '.cm-tooltip': { color: 'var(--dl-mdx-text)', backgroundColor: 'var(--dl-mdx-surface-strong)', border: '1px solid var(--dl-mdx-border-strong)', borderRadius: '12px', overflow: 'hidden' },
      '.cm-tooltip-autocomplete > ul': { maxHeight: '20rem', fontFamily: 'var(--dl-mdx-font-sans, sans-serif)' },
      '.cm-tooltip-autocomplete > ul > li': { padding: '.38rem .65rem' },
      '.cm-tooltip-autocomplete > ul > li[aria-selected]': { color: 'var(--dl-mdx-accent-contrast)', backgroundColor: 'var(--dl-mdx-accent)' },
      '.cm-tooltip-autocomplete > ul > li[aria-selected] .cm-completionDetail': { color: 'inherit' },
      '.cm-completionDetail': { color: 'var(--dl-mdx-text-muted)', fontStyle: 'normal', marginLeft: '.7rem' },
      '.cm-diagnostic': { padding: '.45rem .65rem', color: 'var(--dl-mdx-text)', borderLeftWidth: '3px' },
      '.cm-diagnostic-error': { borderLeftColor: 'var(--dl-mdx-danger, #dc2626)' },
      '.cm-diagnostic-warning': { borderLeftColor: 'var(--dl-mdx-warning, #d97706)' },
      '.cm-diagnostic-info': { borderLeftColor: 'var(--dl-mdx-accent)' },
      '.cm-diagnosticAction': { color: 'var(--dl-mdx-accent-text)', background: 'var(--dl-mdx-accent-surface)', border: '1px solid var(--dl-mdx-border)', borderRadius: '6px' },
      '.cm-dl-hover': { maxWidth: '28rem', padding: '.7rem .8rem', fontFamily: 'var(--dl-mdx-font-sans, sans-serif)', lineHeight: '1.5', whiteSpace: 'pre-wrap' },
      '.cm-dl-code-domain': {
        backgroundColor: 'color-mix(in srgb, var(--dl-mdx-night-soft) 76%, transparent)',
        boxShadow: 'inset 3px 0 0 color-mix(in srgb, var(--dl-mdx-accent) 58%, transparent)',
      },
    })
    const dragonHighlightStyle = language.HighlightStyle.define([
      { tag: highlight.tags.comment, color: 'var(--dl-mdx-text-muted)', fontStyle: 'italic' },
      { tag: [highlight.tags.keyword, highlight.tags.modifier, highlight.tags.controlKeyword], color: 'var(--dl-mdx-code-keyword)', fontWeight: '650' },
      { tag: [highlight.tags.string, highlight.tags.special(highlight.tags.string)], color: 'var(--dl-mdx-code-string)' },
      { tag: [highlight.tags.number, highlight.tags.bool, highlight.tags.null], color: 'var(--dl-mdx-code-number)' },
      { tag: [highlight.tags.operator, highlight.tags.compareOperator, highlight.tags.logicOperator], color: 'var(--dl-mdx-accent-text)' },
      { tag: highlight.tags.function(highlight.tags.variableName), color: 'var(--dl-mdx-code-number)' },
      { tag: [highlight.tags.typeName, highlight.tags.className, highlight.tags.namespace], color: 'var(--dl-mdx-accent-text)' },
      { tag: [highlight.tags.propertyName, highlight.tags.attributeName], color: 'var(--dl-mdx-code-keyword)' },
      { tag: highlight.tags.tagName, color: 'var(--dl-mdx-code-keyword)', fontWeight: '650' },
      { tag: highlight.tags.variableName, color: 'var(--dl-mdx-text)' },
      { tag: [highlight.tags.heading, highlight.tags.strong], color: 'var(--dl-mdx-text)', fontWeight: '700' },
      { tag: [highlight.tags.link, highlight.tags.url], color: 'var(--dl-mdx-accent-text)', textDecoration: 'underline' },
      { tag: highlight.tags.monospace, color: 'var(--dl-mdx-code-keyword)' },
    ])
    const editorTypography = createDlMdxEditorTypography(language, loadedView);

    const mdxLanguageExtensions = props.documentLanguage === 'mdx' ? [
      markdownModule.markdown({ codeLanguages: languageData.languages }),
      language.foldService.of((state, lineStart) => {
        const range = findDlMdxComponentFoldRangeAtLine(state.doc.toString(), lineStart)
        return range ? { from: range.from, to: range.to } : null
      }),
      language.codeFolding({
        preparePlaceholder(state, range) {
          return state.doc.lineAt(range.from).text.trimStart().startsWith('+++component:') ? 'component' : 'code'
        },
        placeholderDOM(_editorView, onclick, kind) {
          const marker = document.createElement('span')
          marker.className = 'cm-foldPlaceholder'
          marker.textContent = kind === 'component' ? '··· 组件代码' : '···'
          marker.setAttribute('aria-label', kind === 'component' ? '已折叠组件代码，点击展开' : '已折叠代码，点击展开')
          marker.title = '点击展开'
          marker.onclick = onclick
          return marker
        },
      }),
      editorTypography,
      autocomplete.autocompletion({
        override: [context => {
          const result = completeDlMdx(context.state.doc.toString(), context.pos, props.registry, props.languageOptions, context.explicit)
          if (!result) return null
          const completionType: Record<string, string> = {
            component: 'class', property: 'property', event: 'event', action: 'function', value: 'constant', variable: 'variable', keyword: 'keyword', snippet: 'text',
          }
          return {
            from: result.from,
            to: result.to,
            options: result.items.map(item => ({
              label: item.label,
              type: completionType[item.kind],
              detail: item.detail,
              info: item.documentation,
              apply: item.apply,
              boost: item.boost,
            })),
          }
        }],
      }),
      lint.linter(editorView => analyzeDlMdx(editorView.state.doc.toString(), props.registry, props.languageOptions).diagnostics.map(item => ({
        from: item.from,
        to: item.to,
        severity: item.severity,
        message: item.message,
        actions: item.fix ? [{
          name: item.fix.label,
          apply(targetView: import('@codemirror/view').EditorView) {
            targetView.dispatch({ changes: { from: item.fix!.from, to: item.fix!.to, insert: item.fix!.insert } })
          },
        }] : undefined,
      })), { delay: 180 }),
      lint.lintGutter(),
      loadedView.hoverTooltip((editorView, position) => {
        const result = hoverDlMdx(editorView.state.doc.toString(), position, props.registry, props.languageOptions)
        if (!result) return null
        return {
          pos: result.from,
          end: result.to,
          create() {
            const dom = document.createElement('div')
            dom.className = 'cm-dl-hover'
            dom.textContent = [result.title, result.detail, result.documentation].filter(Boolean).join('\n')
            return { dom }
          },
        }
      }),
    ] : [];

    let languageExtensions = mdxLanguageExtensions;
    switch (props.documentLanguage) {
      case 'scss': {
        const { sCSS } = await import('@codemirror/legacy-modes/mode/css');
        languageExtensions = [language.StreamLanguage.define(sCSS)];
        break;
      }
      case 'css':
        languageExtensions = [cssLanguage.css()];
        break;
      case 'json':
        languageExtensions = [jsonLanguage.json()];
        break;
      case 'jsx':
      case 'javascript':
      case 'typescript': {
        const jsx = props.documentLanguage === 'jsx';
        const typescript = props.documentLanguage === 'typescript';
        languageExtensions = [javascriptLanguage.javascript({ jsx, typescript })];
        break;
      }
    }
    if (disposed || !host.value) return;

    const clipboardExtension = props.documentLanguage === 'mdx'
      ? loadedView.EditorView.domEventHandlers({
        paste(event, editorView) {
          if (props.readonly || props.disabled) return false
          const nativeMdx = event.clipboardData?.getData(DL_MDX_CLIPBOARD_TYPE)
          if (nativeMdx) {
            event.preventDefault()
            const selection = editorView.state.selection.main
            editorView.dispatch({
              changes: { from: selection.from, to: selection.to, insert: nativeMdx },
              selection: { anchor: selection.from + nativeMdx.length },
              scrollIntoView: true,
            })
            return true
          }
          if (!props.htmlPaste) return false
          const html = event.clipboardData?.getData('text/html')
          if (!html?.trim()) return false
          event.preventDefault()
          const clipboardFiles = [...(event.clipboardData?.items ?? [])]
            .filter(item => item.kind === 'file' && item.type.startsWith('image/'))
            .map(item => item.getAsFile())
            .filter((file): file is File => file !== null)
          const startDocument = editorView.state.doc
          const startSelection = editorView.state.selection.main
          void convertDlHtmlToMdx(html, { attachmentAdapter: props.attachmentAdapter, clipboardFiles })
            .then(result => {
              if (disposed || !view || !result.mdx) return
              const selection = view.state.doc === startDocument ? startSelection : view.state.selection.main
              view.dispatch({
                changes: { from: selection.from, to: selection.to, insert: result.mdx },
                selection: { anchor: selection.from + result.mdx.length },
                scrollIntoView: true,
              })
              emit('html-paste', result)
            })
            .catch(cause => emit('error', cause instanceof Error ? cause : new Error(String(cause))))
          return true
        },
        copy(event, editorView) {
          if (!props.richCopy || !event.clipboardData) return false
          const selection = editorView.state.selection.main
          if (selection.empty) return false
          event.preventDefault()
          writeDlMdxClipboard(event.clipboardData, editorView.state.sliceDoc(selection.from, selection.to))
          return true
        },
        cut(event, editorView) {
          if (!props.richCopy || props.readonly || props.disabled || !event.clipboardData) return false
          const selection = editorView.state.selection.main
          if (selection.empty) return false
          event.preventDefault()
          writeDlMdxClipboard(event.clipboardData, editorView.state.sliceDoc(selection.from, selection.to))
          editorView.dispatch({ changes: { from: selection.from, to: selection.to }, selection: { anchor: selection.from } })
          return true
        },
      })
      : []

    const gutterExtensions = [];
    const inlineExtensions = [];
    if (props.inlinePreview) {
      const inlineExtension = createInlinePreview(loadedState, loadedView, () => view);
      inlineExtensions.push(inlineExtension);
    } else {
      if (props.documentLanguage === 'mdx') {
        const lineNumbers = createDlMdxLineNumbers(loadedView);
        gutterExtensions.push(lineNumbers);
      } else {
        gutterExtensions.push(loadedView.lineNumbers());
      }
      const foldGutter = language.foldGutter({ markerDOM: createFoldMarker });
      gutterExtensions.push(foldGutter);
    }

    view = new loadedView.EditorView({
      parent: host.value,
      state: loadedState.EditorState.create({
        doc: props.modelValue,
        extensions: [
          ...gutterExtensions,
          ...inlineExtensions,
          loadedView.highlightSpecialChars(),
          commands.history(),
          loadedView.drawSelection(),
          language.indentOnInput(),
          language.bracketMatching(),
          language.syntaxHighlighting(dragonHighlightStyle, { fallback: true }),
          ...languageExtensions,
          clipboardExtension,
          loadedView.highlightActiveLine(),
          loadedView.placeholder(props.placeholder),
          loadedView.keymap.of([
            ...(props.documentLanguage === 'mdx' ? [
              { key: 'Mod-b', run: () => { emit('command', 'bold'); return true } },
              { key: 'Mod-i', run: () => { emit('command', 'italic'); return true } },
              { key: 'Mod-k', run: () => { emit('command', 'link'); return true } },
              { key: 'Shift-Alt-f', run: () => { emit('command', 'format'); return true } },
              { key: 'Escape', run: () => { emit('preview-request'); return true } },
              ...autocomplete.completionKeymap,
            ] : []),
            ...commands.defaultKeymap,
            ...language.foldKeymap,
            ...commands.historyKeymap,
            commands.indentWithTab,
          ]),
          dragonTheme,
          loadedView.EditorView.scrollHandler.of((editorView) => {
            if (!props.syncViewport) return false;
            const scroller = editorView.scrollDOM;
            const previousTop = scroller.scrollTop;
            // CodeMirror performs its default scroll after this hook returns.
            queueMicrotask(() => {
              const top = scroller.scrollTop;
              if (top !== previousTop) programmaticScrollTop = top;
            });
            return false;
          }),
          loadedView.EditorView.contentAttributes.of({ 'aria-label': props.ariaLabel, spellcheck: 'true' }),
          editable.of([loadedView.EditorView.editable.of(!props.readonly && !props.disabled), loadedState.EditorState.readOnly.of(props.readonly || props.disabled)]),
          wrapping.of(props.lineWrapping ? loadedView.EditorView.lineWrapping : []),
          loadedView.EditorView.updateListener.of(update => {
            if (update.docChanged) emit('update:modelValue', update.state.doc.toString())
            if (update.selectionSet || update.docChanged) {
              const selection = update.state.selection.main
              emit('selection-change', { start: selection.from, end: selection.to })
              if (!syncingFromPreview) {
                const line = update.state.doc.lineAt(selection.head).number - 1;
                emit('cursor-line-change', line);
              }
            }
          }),
        ],
      }),
    })
    lastScrollTop = view.scrollDOM.scrollTop;
    view.scrollDOM.addEventListener('scroll', reportViewportScroll, { passive: true });
    foldInitialSource();
    if (pendingSelection) {
      const length = view.state.doc.length
      view.dispatch({ selection: { anchor: Math.min(pendingSelection.start, length), head: Math.min(pendingSelection.end, length) }, scrollIntoView: true });
      pendingSelection = undefined
    }
    if (pendingFocus) {
      pendingFocus = false
      view.focus()
    }
    emit('editor-ready');
  } catch (cause) {
    emit('error', cause instanceof Error ? cause : new Error(String(cause)))
  }
})

watch(() => props.modelValue, value => {
  if (!view || value === view.state.doc.toString()) return
  view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value } })
  foldInitialSource();
})

watch(() => props.foldComponents, value => setComponentFolding(value))

watch(() => [props.readonly, props.disabled] as const, ([readonly, disabled]) => {
  if (!view || !editable || !viewModule || !stateModule) return
  view.dispatch({ effects: editable.reconfigure([viewModule.EditorView.editable.of(!readonly && !disabled), stateModule.EditorState.readOnly.of(readonly || disabled)]) })
})

watch(() => props.lineWrapping, value => {
  if (!view || !wrapping || !viewModule) return
  view.dispatch({ effects: wrapping.reconfigure(value ? viewModule.EditorView.lineWrapping : []) })
})

watch(() => [props.registry, props.languageOptions] as const, () => {
  if (view && lintModule && props.documentLanguage === 'mdx') lintModule.forceLinting(view)
}, { deep: true })

onBeforeUnmount(() => {
  disposed = true
  view?.scrollDOM.removeEventListener('scroll', reportViewportScroll);
  view?.destroy()
})

function getSelection(): DlMdxSelection {
  const selection = view?.state.selection.main
  return selection ? { start: selection.from, end: selection.to } : { start: 0, end: 0 }
}

function replaceDocument(source: string, selection: DlMdxSelection) {
  if (!view) {
    pendingSelection = selection
    pendingFocus = true
    emit('update:modelValue', source)
    return
  }
  view.dispatch({
    changes: { from: 0, to: view.state.doc.length, insert: source },
    selection: { anchor: selection.start, head: selection.end },
    scrollIntoView: true,
  })
  view.focus()
}

function focus() {
  if (view) view.focus()
  else pendingFocus = true
}

function setComponentFolding(collapsed: boolean) {
  if (!view || !languageModule || props.documentLanguage !== 'mdx') return
  const effect = collapsed ? languageModule.foldEffect : languageModule.unfoldEffect
  const effects = findDlMdxComponentFoldRanges(view.state.doc.toString()).map(range => effect.of({ from: range.from, to: range.to }))
  if (effects.length) view.dispatch({ effects })
}

function foldCodeBlocks() {
  if (!view || !languageModule || !markdownParser || props.documentLanguage !== 'mdx') return;

  const { state } = view;
  const source = state.doc.toString();
  const tree = languageModule.ensureSyntaxTree(state, state.doc.length, 18) ?? markdownParser.parse(source);
  const foldEffect = languageModule.foldEffect;
  const effects: ReturnType<typeof foldEffect.of>[] = [];
  tree.iterate({
    enter(node) {
      if (node.name !== 'FencedCode' && node.name !== 'CodeBlock') return;
      const from = state.doc.lineAt(node.from).to;
      if (from < node.to) effects.push(foldEffect.of({ from, to: node.to }));
      return false;
    },
  });
  if (effects.length) view.dispatch({ effects });
}

function foldInitialSource() {
  if (props.documentLanguage !== 'mdx') return;
  if (props.foldComponents) setComponentFolding(true);
  if (props.foldCode) foldCodeBlocks();
}

function setAllFolding(collapsed: boolean) {
  if (props.inlinePreview) return;
  if (!view || !languageModule || props.documentLanguage !== 'mdx') return;
  if (collapsed) {
    if (props.foldComponents) setComponentFolding(true);
    foldCodeBlocks();
    return;
  }
  languageModule.unfoldAll(view);
}

function getCursorLine() {
  if (!view) return;
  const { doc, selection } = view.state;
  return doc.lineAt(selection.main.head).number - 1;
}

function reportViewportScroll() {
  if (!view) return;
  const top = view.scrollDOM.scrollTop;
  if (top === lastScrollTop) return;
  lastScrollTop = top;
  const expected = programmaticScrollTop;
  programmaticScrollTop = undefined;
  if (expected !== undefined && Math.abs(top - expected) <= 1) return;
  if (props.syncViewport) emit('viewport-scroll');
}

function getViewportPosition(inset: number) {
  if (!view) return;
  const scroller = view.scrollDOM;
  const top = scroller.getBoundingClientRect().top + scroller.clientTop + inset;
  const height = (top - view.documentTop) / view.scaleY;
  const block = view.lineBlockAtHeight(height);
  const line = view.state.doc.lineAt(block.from).number - 1;
  let progress = 0;
  if (block.height > 0) progress = Math.max(0, Math.min(1, (height - block.top) / block.height));

  const maximum = scroller.scrollHeight - scroller.clientHeight;
  const atStart = scroller.scrollTop <= 1;
  const atEnd = maximum > 1 && scroller.scrollTop >= maximum - 1;
  return { line, progress, atStart, atEnd };
}

function revealLine(sourceLine: number, focusEditor = true) {
  if (!view || !languageModule || !viewModule) {
    if (!focusEditor) return;
    const lines = props.modelValue.split(/\r\n?|\n/);
    const index = Math.min(Math.max(sourceLine, 0), lines.length - 1);
    let position = 0;
    for (let line = 0; line < index; line += 1) position += lines[line].length + 1;
    pendingSelection = { start: position, end: position };
    pendingFocus = true;
    return;
  }

  if (!focusEditor && view.composing) return;
  const state = view.state;
  const target = Math.min(Math.max(sourceLine + 1, 1), state.doc.lines);
  const line = state.doc.line(target);
  const current = state.doc.lineAt(state.selection.main.head);
  if (!focusEditor && target === current.number) {
    const head = state.selection.main.head;
    const caret = view.coordsAtPos(head);
    const bounds = view.scrollDOM.getBoundingClientRect();
    if (caret && caret.top >= bounds.top && caret.bottom <= bounds.bottom) return;
    const scroll = viewModule.EditorView.scrollIntoView(head, { y: 'nearest' });
    view.dispatch({ effects: scroll });
    return;
  }

  const position = line.from;
  const unfold = languageModule.unfoldEffect;
  const scroll = viewModule.EditorView.scrollIntoView(position, { y: 'start', yMargin: 12 });
  const effects: StateEffect<unknown>[] = [scroll];
  languageModule.foldedRanges(state).between(position, position, (from, to) => {
    effects.push(unfold.of({ from, to }));
  });
  syncingFromPreview = !focusEditor;
  try {
    view.dispatch({ selection: { anchor: position }, effects });
  } finally {
    syncingFromPreview = false;
  }
  if (focusEditor) view.focus();
}

defineExpose({ getSelection, getCursorLine, getViewportPosition, replaceDocument, focus, setAllFolding, revealLine });
</script>

<template>
  <div
    ref="host"
    class="dl-mdx__editor-host"
    :class="{ 'is-disabled': disabled, 'dl-mdx__editor-host--text': documentLanguage === 'mdx' }"
  >
    <Teleport v-for="[target, widget] in inlineWidgets" :key="widget.key" :to="target">
      <slot v-if="widget.table" name="inline-table" :editor="widget.table" />
      <slot v-else name="inline-block" :blocks="widget.blocks" />
    </Teleport>
  </div>
</template>

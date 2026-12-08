import { watch, type Ref } from 'vue';
import type { DlMdxDocument } from './dl-mdx.types';

interface SourceEditor {
  getCursorLine(): number | undefined;
  getViewportPosition(inset: number): EditorViewportPosition | undefined;
  revealLine(line: number, focusEditor: boolean): void;
}

interface PreviewDocument {
  article?: HTMLElement;
}

interface SourceAnchor {
  line: number;
  top: number;
}

interface EditorViewportPosition {
  line: number;
  progress: number;
  atStart: boolean;
  atEnd: boolean;
}

interface PreviewCaret {
  node: Node;
  offset: number;
}

type PositionSource =
  | { kind: 'editor-caret'; line?: number }
  | { kind: 'editor-scroll' }
  | { kind: 'preview-scroll' }
  | { kind: 'preview-caret'; caret: PreviewCaret };

const viewportInset = 12;

function paneOrigin(pane: HTMLElement) {
  return pane.getBoundingClientRect().top + pane.clientTop - pane.scrollTop;
}

function measureAnchors(article: HTMLElement, pane: HTMLElement, sourceOffset: number) {
  const anchors: SourceAnchor[] = [];
  const origin = paneOrigin(pane);
  const blocks = article.querySelectorAll<HTMLElement>('[data-mdx-source-line]');
  for (const block of blocks) {
    if (block.closest('.dl-mdx__document') !== article) continue;
    if (!block.getClientRects().length) continue;

    const line = Number(block.dataset.mdxSourceLine) + sourceOffset;
    const top = block.getBoundingClientRect().top - origin;
    anchors.push({ line, top });

    // A Markdown paragraph can render several source lines as explicit line breaks.
    const end = block.dataset.mdxSourceEnd;
    if (end === undefined) continue;
    const breaks = block.querySelectorAll('br');
    const count = Number(end) + sourceOffset - line;
    if (breaks.length !== count) continue;
    for (const [index, lineBreak] of breaks.entries()) {
      const nextTop = lineBreak.getBoundingClientRect().bottom - origin;
      anchors.push({ line: line + index + 1, top: nextTop });
    }
  }

  const byTop = anchors.sort((left, right) => left.top - right.top || left.line - right.line);
  const firstByLine = new Map<number, SourceAnchor>();
  for (const anchor of byTop) {
    if (!firstByLine.has(anchor.line)) firstByLine.set(anchor.line, anchor);
  }
  const byLine = [...firstByLine.values()].sort((left, right) => left.line - right.line);
  return { byTop, byLine };
}

function findAnchorIndex(anchors: SourceAnchor[], key: keyof SourceAnchor, value: number) {
  let low = 0;
  let high = anchors.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (anchors[middle][key] <= value) low = middle + 1;
    else high = middle;
  }
  return Math.max(0, low - 1);
}

function sourceBlock(node: Node, article: HTMLElement) {
  let element = node.parentElement as Element | null;
  if (node.nodeType === Node.ELEMENT_NODE) element = node as Element;
  const block = element?.closest<HTMLElement>('[data-mdx-source-line]');
  if (block?.closest('.dl-mdx__document') === article) return block;
}

function caretLine(caret: PreviewCaret, article: HTMLElement, pane: HTMLElement, sourceOffset: number, byTop: SourceAnchor[]) {
  const block = sourceBlock(caret.node, article);
  if (!block) return;
  const first = Number(block.dataset.mdxSourceLine) + sourceOffset;
  const end = block.dataset.mdxSourceEnd;
  if (end === undefined || caret.node.nodeType !== Node.TEXT_NODE) return first;

  const text = caret.node as Text;
  if (caret.offset > text.length) return first;
  const range = article.ownerDocument.createRange();
  range.setStart(text, caret.offset);
  range.collapse(true);
  if (!range.getClientRects().length) return first;

  const bounds = range.getBoundingClientRect();
  const y = bounds.top + bounds.height / 2 - paneOrigin(pane);
  const index = findAnchorIndex(byTop, 'top', y);
  const anchor = byTop[index];
  if (!anchor) return first;
  const last = Number(end) + sourceOffset;
  return Math.max(first, Math.min(last, anchor.line));
}

function previewScrollTarget(anchors: SourceAnchor[], viewport: EditorViewportPosition, maximum: number) {
  if (viewport.atStart) return 0;
  if (viewport.atEnd) return maximum;

  const position = viewport.line + viewport.progress;
  const index = findAnchorIndex(anchors, 'line', position);
  const first = anchors[index];
  if (!first || position < first.line) return 0;

  const next = anchors[index + 1];
  let top = first.top;
  if (next) {
    const ratio = (position - first.line) / (next.line - first.line);
    top += (next.top - first.top) * ratio;
  }
  return top - viewportInset;
}

export function useDlMdxSplitSync(
  enabled: Ref<boolean>,
  previewCurrent: Ref<boolean>,
  parsedDocument: Ref<DlMdxDocument>,
  editor: Ref<SourceEditor | undefined>,
  preview: Ref<PreviewDocument | undefined>,
  pane: Ref<HTMLElement | undefined>,
) {
  let anchors: ReturnType<typeof measureAnchors> | undefined;
  let frame = 0;
  let programmaticTop: number | undefined;
  let source: PositionSource = { kind: 'editor-caret' };

  function align() {
    frame = 0;
    const container = pane.value;
    const article = preview.value?.article;
    if (!enabled.value || !previewCurrent.value || !container || !article) return;
    const offset = parsedDocument.value.sourceLineOffset ?? 0;
    if (!anchors) anchors = measureAnchors(article, container, offset);
    const sourceEditor = editor.value;

    if (source.kind === 'preview-scroll') {
      const top = container.scrollTop + viewportInset;
      const index = findAnchorIndex(anchors.byTop, 'top', top + 1);
      const anchor = anchors.byTop[index];
      if (anchor) sourceEditor?.revealLine(anchor.line, false);
      return;
    }
    if (source.kind === 'preview-caret') {
      const line = caretLine(source.caret, article, container, offset, anchors.byTop);
      if (line !== undefined) sourceEditor?.revealLine(line, false);
      return;
    }

    const maximum = Math.max(0, container.scrollHeight - container.clientHeight);
    let top = 0;
    if (source.kind === 'editor-scroll') {
      const viewport = sourceEditor?.getViewportPosition(viewportInset);
      if (!viewport) return;
      top = previewScrollTarget(anchors.byLine, viewport, maximum);
    } else {
      const line = source.line ?? sourceEditor?.getCursorLine();
      if (line === undefined) return;
      const index = findAnchorIndex(anchors.byLine, 'line', line);
      const anchor = anchors.byLine[index];
      if (!anchor) return;
      if (line > anchors.byLine[0].line) top = anchor.top - viewportInset;
    }
    top = Math.min(maximum, Math.max(0, top));
    if (Math.abs(container.scrollTop - top) <= 1) return;

    container.scrollTo({ top, behavior: 'instant' });
    programmaticTop = container.scrollTop;
  }

  function queueAlignment() {
    if (!enabled.value || !previewCurrent.value || frame) return;
    frame = requestAnimationFrame(align);
  }

  function invalidateAnchors() {
    anchors = undefined;
    queueAlignment();
  }

  function fromEditor(line: number) {
    source = { kind: 'editor-caret', line };
    queueAlignment();
  }

  function fromEditorScroll() {
    if (!enabled.value) return;
    source = { kind: 'editor-scroll' };
    queueAlignment();
  }

  function editorReady() {
    const line = editor.value?.getCursorLine();
    if (line !== undefined) fromEditor(line);
  }

  function fromPreview() {
    if (!enabled.value) return;
    const container = pane.value;
    if (!container) return;
    const expected = programmaticTop;
    programmaticTop = undefined;
    if (expected !== undefined && Math.abs(container.scrollTop - expected) <= 1) return;

    source = { kind: 'preview-scroll' };
    queueAlignment();
  }

  watch([enabled, pane, () => preview.value?.article], ([active, container, article], _last, onCleanup) => {
    if (!active || !container || !article) return;
    const previewArticle = article;

    const sizeObserver = new ResizeObserver(invalidateAnchors);
    sizeObserver.observe(container);
    sizeObserver.observe(article);
    const codeObserver = new MutationObserver(invalidateAnchors);
    codeObserver.observe(article, { subtree: true, attributeFilter: ['data-collapsed'] });
    invalidateAnchors();

    const ownerDocument = article.ownerDocument;
    function fromPreviewCaret(node: Node, offset: number) {
      if (!sourceBlock(node, previewArticle)) return;
      const caret = { node, offset };
      source = { kind: 'preview-caret', caret };
      queueAlignment();
    }

    function readSelection() {
      const selection = ownerDocument.getSelection();
      if (!selection?.focusNode) return;
      fromPreviewCaret(selection.focusNode, selection.focusOffset);
    }

    function readClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest('a, button, input, textarea, select, [contenteditable]')) return;
      const block = sourceBlock(target, previewArticle);
      if (!block) return;
      const selection = ownerDocument.getSelection();
      if (selection && !selection.isCollapsed) {
        readSelection();
        return;
      }

      const point = ownerDocument.caretPositionFromPoint?.(event.clientX, event.clientY);
      if (point && block.contains(point.offsetNode)) {
        fromPreviewCaret(point.offsetNode, point.offset);
        return;
      }
      const range = ownerDocument.caretRangeFromPoint?.(event.clientX, event.clientY);
      if (range && block.contains(range.startContainer)) {
        fromPreviewCaret(range.startContainer, range.startOffset);
      }
    }

    ownerDocument.addEventListener('selectionchange', readSelection);
    article.addEventListener('click', readClick);

    onCleanup(() => {
      sizeObserver.disconnect();
      codeObserver.disconnect();
      ownerDocument.removeEventListener('selectionchange', readSelection);
      article.removeEventListener('click', readClick);
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      anchors = undefined;
      programmaticTop = undefined;
      source = { kind: 'editor-caret' };
    });
  }, { flush: 'post' });
  watch([parsedDocument, previewCurrent], invalidateAnchors, { flush: 'post' });

  return { editorReady, fromEditor, fromEditorScroll, fromPreview };
}

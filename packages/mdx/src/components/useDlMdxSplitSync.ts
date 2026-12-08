import { watch, type Ref } from 'vue';
import type { DlMdxDocument } from './dl-mdx.types';

interface SourceEditor {
  getCursorLine(): number | undefined;
  revealLine(line: number, focusEditor: boolean): void;
}

interface PreviewDocument {
  article?: HTMLElement;
}

interface SourceAnchor {
  line: number;
  top: number;
}

const viewportInset = 12;

function measureAnchors(article: HTMLElement, pane: HTMLElement, sourceOffset: number) {
  const anchors: SourceAnchor[] = [];
  const origin = pane.getBoundingClientRect().top + pane.clientTop - pane.scrollTop;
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

function findAnchor(anchors: SourceAnchor[], key: keyof SourceAnchor, value: number) {
  let low = 0;
  let high = anchors.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (anchors[middle][key] <= value) low = middle + 1;
    else high = middle;
  }
  return anchors[Math.max(0, low - 1)];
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
  let cursorLine: number | undefined;
  let programmaticTop: number | undefined;
  let direction: 'editor' | 'preview' = 'editor';

  function align() {
    frame = 0;
    const container = pane.value;
    const article = preview.value?.article;
    if (!enabled.value || !previewCurrent.value || !container || !article) return;
    if (!anchors) {
      const offset = parsedDocument.value.sourceLineOffset ?? 0;
      anchors = measureAnchors(article, container, offset);
    }

    if (direction === 'preview') {
      const top = container.scrollTop + viewportInset;
      const anchor = findAnchor(anchors.byTop, 'top', top + 1);
      if (anchor) editor.value?.revealLine(anchor.line, false);
      return;
    }

    const line = cursorLine ?? editor.value?.getCursorLine();
    if (line === undefined) return;
    const anchor = findAnchor(anchors.byLine, 'line', line);
    if (!anchor) return;
    const maximum = Math.max(0, container.scrollHeight - container.clientHeight);
    let top = 0;
    if (line > anchors.byLine[0].line) {
      top = Math.min(maximum, Math.max(0, anchor.top - viewportInset));
    }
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
    cursorLine = line;
    direction = 'editor';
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

    direction = 'preview';
    queueAlignment();
  }

  watch([enabled, pane, () => preview.value?.article], ([active, container, article], _last, onCleanup) => {
    if (!active || !container || !article) return;

    const sizeObserver = new ResizeObserver(invalidateAnchors);
    sizeObserver.observe(container);
    sizeObserver.observe(article);
    const codeObserver = new MutationObserver(invalidateAnchors);
    codeObserver.observe(article, { subtree: true, attributeFilter: ['data-collapsed'] });
    invalidateAnchors();

    onCleanup(() => {
      sizeObserver.disconnect();
      codeObserver.disconnect();
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      anchors = undefined;
      programmaticTop = undefined;
      cursorLine = undefined;
      direction = 'editor';
    });
  }, { flush: 'post' });
  watch([parsedDocument, previewCurrent], invalidateAnchors, { flush: 'post' });

  return { editorReady, fromEditor, fromPreview };
}

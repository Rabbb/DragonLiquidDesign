import { shallowReactive, watch } from 'vue';
import type { EditorState, Text } from '@codemirror/state';
import type { DecorationSet, EditorView } from '@codemirror/view';
import type { DlMdxBlock, DlMdxDocument } from './dl-mdx.types';

export interface DlMdxInlinePreview {
  document: DlMdxDocument;
  source: string;
}

interface PreviewRange {
  from: number;
  to: number;
  blocks: DlMdxBlock[];
  key: string;
}

function readRanges(preview: DlMdxInlinePreview | undefined, source: Text) {
  const ranges: PreviewRange[] = [];
  if (!preview) return ranges;
  const parsedSource = preview.source.replace(/\r\n?/g, '\n');
  if (parsedSource !== source.toString()) return ranges;

  const offset = preview.document.sourceLineOffset ?? 0;
  const groups = new Map<number, DlMdxBlock[]>();
  for (const block of preview.document.blocks) {
    const start = block.sourceLine;
    if (start === undefined) continue;
    const line = start + offset + 1;
    if (line < 1 || line > source.lines) continue;

    let blocks = groups.get(line);
    if (!blocks) {
      blocks = [];
      groups.set(line, blocks);
    }
    blocks.push(block);
  }

  const starts = [...groups.keys()].sort((left, right) => left - right);
  for (const [index, start] of starts.entries()) {
    const blocks = groups.get(start);
    if (!blocks) continue;

    // Leave blank separator lines in the source so new blocks can be typed between previews.
    const nextStart = starts[index + 1] ?? source.lines + 1;
    let end = nextStart - 1;
    while (end > start && !source.line(end).text.trim()) end -= 1;
    const from = source.line(start).from;
    const to = source.line(end).to;
    const key = JSON.stringify(blocks);
    if (from < to) ranges.push({ from, to, blocks, key });
  }
  return ranges;
}

export function useDlMdxInlinePreview(getPreview: () => DlMdxInlinePreview | undefined) {
  const widgets = shallowReactive(new Map<HTMLElement, { key: symbol; blocks: DlMdxBlock[] }>());
  let updatePreview: (() => void) | undefined;

  watch(getPreview, () => updatePreview?.());

  function createExtension(
    stateModule: typeof import('@codemirror/state'),
    viewModule: typeof import('@codemirror/view'),
    getView: () => EditorView | undefined,
  ) {
    const { EditorSelection, StateEffect, StateField } = stateModule;
    const { Decoration, EditorView, WidgetType } = viewModule;

    class PreviewWidget extends WidgetType {
      constructor(readonly range: PreviewRange) {
        super();
      }

      eq(other: PreviewWidget) {
        return this.range.key === other.range.key;
      }

      toDOM(view: EditorView) {
        const element = document.createElement('div');
        element.className = 'dl-mdx__inline-block';
        element.addEventListener('click', (event) => {
          if (event.defaultPrevented || view.state.readOnly) return;
          const target = event.target;
          if (target instanceof Element) {
            const control = target.closest('a, button, input, textarea, select, [role="button"], [contenteditable="true"]');
            if (control && element.contains(control)) return;
          }

          let anchor = view.posAtDOM(element);
          if (target instanceof Element) {
            const mapped = target.closest<HTMLElement>('[data-mdx-source-line]');
            const start = this.range.blocks[0]?.sourceLine;
            if (mapped && start !== undefined) {
              const source = view.state.doc;
              const offset = Number(mapped.dataset.mdxSourceLine) - start;
              const line = source.lineAt(anchor).number + offset;
              if (Number.isInteger(line) && line >= 1 && line <= source.lines) anchor = source.line(line).from;
            }
          }
          const selection = EditorSelection.cursor(anchor);
          view.dispatch({ selection, scrollIntoView: true });
          view.focus();
        });
        widgets.set(element, { key: Symbol(), blocks: this.range.blocks });
        return element;
      }

      destroy(element: HTMLElement) {
        widgets.delete(element);
      }
    }

    type PreviewState = { ranges: PreviewRange[]; decorations: DecorationSet };
    const replacePreview = StateEffect.define<DlMdxInlinePreview | undefined>();

    function renderRanges(ranges: PreviewRange[], state: EditorState): PreviewState {
      const visible = [];
      for (const range of ranges) {
        const selected = state.selection.ranges.some((selection) => {
          return selection.from <= range.to && selection.to >= range.from;
        });
        if (selected) continue;

        const widget = new PreviewWidget(range);
        const replacement = Decoration.replace({ widget, block: true, inclusive: false });
        visible.push(replacement.range(range.from, range.to));
      }
      const decorations = Decoration.set(visible);
      return { ranges, decorations };
    }

    const field = StateField.define<PreviewState>({
      create(state) {
        const preview = getPreview();
        const ranges = readRanges(preview, state.doc);
        return renderRanges(ranges, state);
      },
      update(previous, transaction) {
        for (const effect of transaction.effects) {
          if (!effect.is(replacePreview)) continue;
          const ranges = readRanges(effect.value, transaction.newDoc);
          return renderRanges(ranges, transaction.state);
        }

        if (!transaction.docChanged && !transaction.selection) return previous;
        if (!transaction.docChanged) return renderRanges(previous.ranges, transaction.state);

        // Retain unaffected previews during the parser debounce. Anything edited stays as source.
        const ranges: PreviewRange[] = [];
        for (const range of previous.ranges) {
          if (transaction.changes.touchesRange(range.from, range.to)) continue;
          const from = transaction.changes.mapPos(range.from, 1);
          const to = transaction.changes.mapPos(range.to, -1);
          if (from < to) ranges.push({ ...range, from, to });
        }
        return renderRanges(ranges, transaction.state);
      },
      provide: (previewField) => EditorView.decorations.from(previewField, (preview) => preview.decorations),
    });

    updatePreview = () => {
      const view = getView();
      if (!view) return;
      const preview = getPreview();
      const effect = replacePreview.of(preview);
      view.dispatch({ effects: effect });
    };
    return field;
  }

  return { createExtension, widgets };
}

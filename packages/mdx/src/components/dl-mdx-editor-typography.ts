import type * as CodeMirrorLanguage from '@codemirror/language';
import type * as CodeMirrorView from '@codemirror/view';

export function createDlMdxLineNumbers(view: typeof CodeMirrorView) {
  class LineNumber extends view.GutterMarker {
    constructor(readonly label: string, readonly lineHeight?: number) {
      super();
    }

    eq(other: LineNumber) {
      return this.label === other.label && this.lineHeight === other.lineHeight;
    }

    toDOM() {
      const label = document.createElement('span');
      label.textContent = this.label;
      if (this.lineHeight !== undefined) {
        const height = `${this.lineHeight}px`;
        label.style.display = 'block';
        label.style.lineHeight = height;
        label.style.fontSize = `min(0.85em, ${height})`;
      }
      return label;
    }
  }

  function makeSpacer(editor: CodeMirrorView.EditorView) {
    const digits = String(editor.state.doc.lines).length;
    const widest = '9'.repeat(digits);
    return new LineNumber(widest);
  }

  return view.gutter({
    class: 'cm-lineNumbers',
    lineMarker(editor, block) {
      const { number } = editor.state.doc.lineAt(block.from);
      // Keep the number on the first visual row, including shortened blank lines.
      const measuredHeight = Math.min(editor.defaultLineHeight, block.height);
      const lineHeight = measuredHeight / editor.scaleY;
      const label = String(number);
      return new LineNumber(label, lineHeight);
    },
    initialSpacer: makeSpacer,
    updateSpacer: (_spacer, update) => makeSpacer(update.view),
  });
}

export function createDlMdxEditorTypography(
  language: typeof CodeMirrorLanguage,
  view: typeof CodeMirrorView,
) {
  function readDecorations(editor: CodeMirrorView.EditorView) {
    const { state, viewport } = editor;
    const firstVisible = state.doc.lineAt(viewport.from).number;
    const lastVisible = state.doc.lineAt(viewport.to).number;
    const lineClasses = new Map<number, Set<string>>();
    const marks: ReturnType<CodeMirrorView.Decoration['range']>[] = [];

    function addLineClass(line: number, className: string) {
      let classes = lineClasses.get(line);
      if (!classes) {
        classes = new Set();
        lineClasses.set(line, classes);
      }
      classes.add(className);
    }

    const tree = language.syntaxTree(state);
    tree.iterate({
      from: viewport.from,
      to: viewport.to,
      enter(node) {
        const firstLine = state.doc.lineAt(node.from).number;
        const lastPosition = Math.max(node.from, node.to - 1);
        const lastLine = state.doc.lineAt(lastPosition).number;
        if (node.name === 'FencedCode' || node.name === 'CodeBlock') {
          const first = Math.max(firstLine, firstVisible);
          const last = Math.min(lastLine, lastVisible);
          for (let line = first; line <= last; line += 1) addLineClass(line, 'cm-dl-code-domain');
          return false;
        }

        if (node.name === 'InlineCode') {
          const mark = view.Decoration.mark({ class: 'cm-dl-inline-code' });
          marks.push(mark.range(node.from, node.to));
        }

        if (firstLine < firstVisible || firstLine > lastVisible) return;

        const heading = /^(?:ATX|Setext)Heading([1-6])$/.exec(node.name);
        if (heading) {
          addLineClass(firstLine, 'cm-dl-heading');
          addLineClass(firstLine, `cm-dl-heading-${heading[1]}`);
        }
        if (node.name === 'Blockquote') addLineClass(firstLine, 'cm-dl-quote');
        if (node.name === 'ListItem') addLineClass(firstLine, 'cm-dl-list');
        if (node.name !== 'Paragraph') return;

        const parent = node.node.parent;
        if (parent?.name === 'Document' || parent?.name === 'Blockquote') {
          addLineClass(firstLine, 'cm-dl-paragraph-start');
        }
      },
    });

    for (let line = firstVisible; line <= lastVisible; line += 1) {
      const sourceLine = state.doc.line(line);
      const classes = lineClasses.get(line);
      if (!sourceLine.text.trim() && !classes?.has('cm-dl-code-domain')) {
        addLineClass(line, 'cm-dl-block-gap');
      }
    }

    for (const [line, classes] of lineClasses) {
      const position = state.doc.line(line).from;
      const classNames = Array.from(classes).join(' ');
      const decoration = view.Decoration.line({ class: classNames });
      marks.push(decoration.range(position));
    }
    return view.Decoration.set(marks, true);
  }

  return view.ViewPlugin.define((editor) => ({
    decorations: readDecorations(editor),
    update(update) {
      const previousTree = language.syntaxTree(update.startState);
      const currentTree = language.syntaxTree(update.state);
      if (update.docChanged || update.viewportChanged || previousTree !== currentTree) {
        this.decorations = readDecorations(update.view);
      }
    },
  }), { decorations: (value) => value.decorations });
}

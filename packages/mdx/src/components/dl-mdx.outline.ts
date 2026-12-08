import { parseDlMdx } from './dl-mdx.parser'
import type { DlMdxBlock, DlMdxDocument, DlMdxInlineToken } from './dl-mdx.types'

export interface DlMdxOutlineItem {
  id: string
  label: string
  level: number
}

export interface DlMdxHeadingEntry extends DlMdxOutlineItem {
  sourceLine?: number;
}

export interface DlMdxOutlineNode extends DlMdxOutlineItem {
  children: DlMdxOutlineNode[];
}

function inlineText(tokens: readonly DlMdxInlineToken[]): string {
  return tokens.map(token => {
    if (token.type === 'text' || token.type === 'code') return token.value
    if (token.type === 'break') return ' '
    if (token.type === 'image') return token.alt
    return inlineText(token.children)
  }).join('').replace(/\s+/g, ' ').trim()
}

function collect(blocks: readonly DlMdxBlock[], output: DlMdxHeadingEntry[]) {
  for (const block of blocks) {
    if (block.type === 'heading') {
      const label = inlineText(block.tokens);
      output.push({ id: block.id, label, level: block.level, sourceLine: block.sourceLine });
    }
    else if (block.type === 'blockquote') collect(block.blocks, output)
    else if (block.type === 'list') block.items.forEach(item => collect(item.children, output))
  }
}

export function dlMdxHeadingEntries(document: DlMdxDocument): DlMdxHeadingEntry[] {
  const entries: DlMdxHeadingEntry[] = [];
  collect(document.blocks, entries);
  return entries;
}

export function createDlMdxOutline(source: string | DlMdxDocument): DlMdxOutlineItem[] {
  let document: DlMdxDocument;
  if (typeof source === 'string') document = parseDlMdx(source);
  else document = source;
  const entries = dlMdxHeadingEntries(document);
  return entries.map(({ id, label, level }) => ({ id, label, level }));
}

export function dlMdxHasCode(blocks: readonly DlMdxBlock[]): boolean {
  for (const block of blocks) {
    if (block.type === 'code') return true;
    if (block.type === 'blockquote' && dlMdxHasCode(block.blocks)) return true;
    if (block.type !== 'list') continue;
    for (const item of block.items) {
      if (dlMdxHasCode(item.children)) return true;
    }
  }
  return false;
}

export function dlMdxOutlineTree(items: readonly DlMdxOutlineItem[]): DlMdxOutlineNode[] {
  const roots: DlMdxOutlineNode[] = [];
  const stack: DlMdxOutlineNode[] = [];
  for (const item of items) {
    while (stack.length) {
      const previous = stack.at(-1);
      if (previous && previous.level < item.level) break;
      stack.pop();
    }

    const node: DlMdxOutlineNode = { ...item, children: [] };
    const parent = stack.at(-1);
    if (parent) parent.children.push(node);
    else roots.push(node);
    stack.push(node);
  }
  return roots;
}

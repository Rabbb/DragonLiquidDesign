import { describe, expect, it } from 'vitest'
import { createDlMdxOutline, dlMdxHeadingEntries, dlMdxOutlineTree } from './dl-mdx.outline';
import { parseDlMdx } from './dl-mdx.parser';

describe('MarkdownX document outline', () => {
  it('creates a stable outline from rendered headings and strips inline syntax', () => {
    const outline = createDlMdxOutline('---\ntitle: Hidden\n---\n# Project **Alpha**\n\n## `API` notes\n\n# Project Alpha')

    expect(outline).toEqual([
      { id: 'project-alpha', label: 'Project Alpha', level: 1 },
      { id: 'api-notes', label: 'API notes', level: 2 },
      { id: 'project-alpha-2', label: 'Project Alpha', level: 1 },
    ])
  })

  it('groups skipped heading levels and retains their original source lines for navigation', () => {
    const source = '# Root\n\n> ### Nested\n\n## Another\n\n# Root';
    const document = parseDlMdx(source);
    const headings = dlMdxHeadingEntries(document);
    const tree = dlMdxOutlineTree(headings);
    expect(headings.map((heading) => heading.sourceLine)).toEqual([0, 2, 4, 6]);
    expect(tree.map((node) => node.id)).toEqual(['root', 'root-2']);
    expect(tree[0].children.map((node) => node.id)).toEqual(['nested', 'another']);
  });
})

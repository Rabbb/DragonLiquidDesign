import { describe, expect, it } from 'vitest';
import { dlMdxTypographyStyle, parseDlMdxDocumentOptions, writeDlMdxDocumentOptions } from './dl-mdx-document-options';

describe('document options', () => {
  it('round-trips body and companion source independently', () => {
    const body = '# Title\r\n\r\nParagraph\r\n';
    const options = {
      typography: { fontSize: 18, lineHeight: 1.8, paragraphGap: 0, firstLineIndent: 2, align: 'center' as const },
      scss: '$color: #543210;\nstrong { color: $color; }',
      jsx: 'export function Note() {\n  return <strong>Note</strong>;\n}',
    };
    const source = writeDlMdxDocumentOptions(body, options);

    expect(parseDlMdxDocumentOptions(source)).toEqual({ body, options });
    expect(writeDlMdxDocumentOptions(body, {})).toBe(body);
  });

  it('preserves regular fenced examples and rejects invalid settings', () => {
    const example = '# Title\n\n~~~~dlmdx-document-v1\n{"version":2}\n~~~~';
    expect(parseDlMdxDocumentOptions(example)).toEqual({ body: example, options: {} });
    const style = dlMdxTypographyStyle({ fontSize: 999, lineHeight: Number.NaN, paragraphGap: 0, firstLineIndent: 2 });
    expect(style).toEqual({ '--dl-mdx-document-gap': '0px', '--dl-mdx-document-indent': '2em' });
  });
});

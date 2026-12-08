export const dlMdxDocumentAlignments = ['start', 'center', 'end', 'justify'] as const;
export type DlMdxDocumentAlignment = (typeof dlMdxDocumentAlignments)[number];

export interface DlMdxDocumentTypography {
  fontSize?: number;
  lineHeight?: number;
  paragraphGap?: number;
  firstLineIndent?: number;
  align?: DlMdxDocumentAlignment;
}

export interface DlMdxDocumentOptions {
  typography?: DlMdxDocumentTypography;
  scss?: string;
  jsx?: string;
}

export const dlMdxTypographyLimits = {
  fontSize: { min: 10, max: 40 },
  lineHeight: { min: 1, max: 3 },
  paragraphGap: { min: 0, max: 64 },
  firstLineIndent: { min: 0, max: 8 },
} as const;

const optionsFence = /\r?\n\r?\n~~~~dlmdx-document-v1\r?\n([^\r\n]+)\r?\n~~~~(?:\r?\n)?$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object') return false;
  return !Array.isArray(value);
}

function normalizeTypography(value: unknown): DlMdxDocumentTypography {
  const typography: DlMdxDocumentTypography = {};
  if (!isRecord(value)) return typography;

  const keys = Object.keys(dlMdxTypographyLimits) as (keyof typeof dlMdxTypographyLimits)[];
  for (const key of keys) {
    const input = value[key];
    const { min, max } = dlMdxTypographyLimits[key];
    if (typeof input !== 'number' || !Number.isFinite(input)) continue;
    if (input < min || input > max) continue;
    typography[key] = input;
  }

  for (const align of dlMdxDocumentAlignments) {
    if (align === value.align) typography.align = align;
  }
  return typography;
}

export function parseDlMdxDocumentOptions(source: string): { body: string; options: DlMdxDocumentOptions } {
  const match = optionsFence.exec(source);
  if (!match) return { body: source, options: {} };

  try {
    const input: unknown = JSON.parse(match[1]);
    if (!isRecord(input) || input.version !== 1) return { body: source, options: {} };

    const options: DlMdxDocumentOptions = {};
    const typography = normalizeTypography(input.typography);
    if (Object.keys(typography).length) options.typography = typography;
    if (typeof input.scss === 'string') options.scss = input.scss;
    if (typeof input.jsx === 'string') options.jsx = input.jsx;

    const body = source.slice(0, match.index);
    return { body, options };
  } catch {
    return { body: source, options: {} };
  }
}

export function writeDlMdxDocumentOptions(body: string, options: DlMdxDocumentOptions): string {
  const stored: DlMdxDocumentOptions = {};
  const typography = normalizeTypography(options.typography);
  if (Object.keys(typography).length) stored.typography = typography;
  if (options.scss) stored.scss = options.scss;
  if (options.jsx) stored.jsx = options.jsx;
  if (!Object.keys(stored).length) return body;

  const metadata = JSON.stringify({ version: 1, ...stored });
  return `${body}\n\n~~~~dlmdx-document-v1\n${metadata}\n~~~~`;
}

export function dlMdxTypographyStyle(value?: DlMdxDocumentTypography): Record<string, string> {
  const typography = normalizeTypography(value);
  const style: Record<string, string> = {};
  if (typography.fontSize !== undefined) style['--dl-mdx-document-font-size'] = `${typography.fontSize}px`;
  if (typography.lineHeight !== undefined) style['--dl-mdx-document-line-height'] = String(typography.lineHeight);
  if (typography.paragraphGap !== undefined) style['--dl-mdx-document-gap'] = `${typography.paragraphGap}px`;
  if (typography.firstLineIndent !== undefined) style['--dl-mdx-document-indent'] = `${typography.firstLineIndent}em`;
  if (typography.align) style['--dl-mdx-document-align'] = typography.align;
  return style;
}

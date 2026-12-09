import { splitTableRow } from './dl-mdx.parser';

export interface InlineMarkdownTable {
  rows: string[][];
  dividers: string[];
  indent: string;
}

export interface InlineTableEditor {
  source: string;
  replace: (source: string) => boolean;
}

export function readInlineTable(source: string): InlineMarkdownTable {
  const [header, separator, ...body] = source.split('\n');
  const dividers = splitTableRow(separator ?? '', true);
  const rows = [header, ...body].map((line) => splitTableRow(line, true));
  const width = Math.max(dividers.length, ...rows.map((row) => row.length));
  for (const row of rows) {
    while (row.length < width) row.push('');
  }
  while (dividers.length < width) dividers.push('---');
  const indent = /^ */.exec(header)?.[0] ?? '';
  return { rows, dividers, indent };
}

export function inlineTableCell(value: string) {
  let escaped = false;
  let cell = '';
  for (const character of value.trim()) {
    if (character === '|' && !escaped) cell += '\\';
    cell += character;
    escaped = character === '\\' && !escaped;
  }
  return cell;
}

export function writeInlineTable(table: InlineMarkdownTable) {
  const [header, ...body] = table.rows;
  const rows = [header, table.dividers, ...body];
  return rows.map((row) => `${table.indent}| ${row.join(' | ')} |`).join('\n');
}

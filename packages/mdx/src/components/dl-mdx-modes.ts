import type { DlMdxMode } from './dl-mdx.types';

export const dlMdxModeLabels: Readonly<Record<DlMdxMode, string>> = {
  edit: '编辑',
  preview: '预览',
  split: '分栏',
  inline: '即时编辑',
};

export const dlMdxModeOptions: ReadonlyArray<{ value: DlMdxMode; label: string }> = [
  { value: 'edit', label: dlMdxModeLabels.edit },
  { value: 'preview', label: dlMdxModeLabels.preview },
  { value: 'split', label: dlMdxModeLabels.split },
  { value: 'inline', label: dlMdxModeLabels.inline },
];

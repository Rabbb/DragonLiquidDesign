export const dlMdxOutlineWidth = { min: 144, max: 420, default: 216 } as const;
export const dlMdxPreviewWidth = { min: 240, max: 1280, default: 864 } as const;

export type DlMdxRulerMode = 'distance' | 'width';

export const dlMdxRulerModes: ReadonlyArray<{ value: DlMdxRulerMode; label: string }> = [
  { value: 'distance', label: '距离刻度' },
  { value: 'width', label: '实际宽度' },
];

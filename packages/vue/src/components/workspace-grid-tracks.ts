export interface DlWorkspaceGridLayout {
  key: string;
  columns: number;
  rows: number;
}

type WorkspaceTracks = { columns: number[]; rows: number[] };

function readAxis(value: unknown, count: number): number[] {
  if (Array.isArray(value) && value.length === count && value.every(size => typeof size === 'number' && Number.isFinite(size) && size > 0)) {
    const total = value.reduce((sum, size) => sum + size, 0);
    if (Number.isFinite(total)) return value;
  }
  return Array<number>(count).fill(1);
}

export function restoreWorkspaceTracks(storageKey: string | undefined, layout: DlWorkspaceGridLayout): WorkspaceTracks {
  let saved: Partial<Record<keyof WorkspaceTracks, unknown>> | undefined;
  if (storageKey) {
    try {
      const raw = localStorage.getItem(`${storageKey}.${layout.key}`);
      if (raw) saved = JSON.parse(raw);
    } catch {
      // The grid uses equal tracks while browser storage is unavailable.
    }
  }
  return { columns: readAxis(saved?.columns, layout.columns), rows: readAxis(saved?.rows, layout.rows) };
}

export function rememberWorkspaceTracks(storageKey: string | undefined, layout: DlWorkspaceGridLayout, tracks: WorkspaceTracks) {
  if (!storageKey) return;
  try {
    localStorage.setItem(`${storageKey}.${layout.key}`, JSON.stringify(tracks));
  } catch {
    // Resizing still applies to the current grid.
  }
}

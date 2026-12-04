import type { AgogicTerm } from './types';

export interface AgogicRange {
  term: AgogicTerm;
  minBpm: number;
  maxBpm: number;
  defaultBpm: number;
}

export const MIN_BPM = 20;
export const MAX_BPM = 300;

export const AGOGIC_RANGES: readonly AgogicRange[] = [
  { term: 'Largo', minBpm: 40, maxBpm: 60, defaultBpm: 50 },
  { term: 'Adagio', minBpm: 60, maxBpm: 76, defaultBpm: 68 },
  { term: 'Andante', minBpm: 76, maxBpm: 108, defaultBpm: 92 },
  { term: 'Moderato', minBpm: 108, maxBpm: 120, defaultBpm: 114 },
  { term: 'Allegretto', minBpm: 112, maxBpm: 128, defaultBpm: 120 },
  { term: 'Allegro', minBpm: 120, maxBpm: 156, defaultBpm: 138 },
  { term: 'Vivace', minBpm: 156, maxBpm: 176, defaultBpm: 166 },
  { term: 'Presto', minBpm: 168, maxBpm: 220, defaultBpm: 184 },
] as const;

export function clampBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return 120;
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)));
}

export function getDefaultBpmForAgogic(term: AgogicTerm): number {
  const found = AGOGIC_RANGES.find((r) => r.term === term);
  return found ? found.defaultBpm : 120;
}

export function getAgogicForBpm(bpm: number): AgogicTerm | undefined {
  const rounded = Math.round(bpm);
  // Prefer primary non-overlapping ranges first
  const preferredOrder: AgogicTerm[] = [
    'Largo',
    'Adagio',
    'Andante',
    'Moderato',
    'Allegro',
    'Vivace',
    'Presto',
    'Allegretto',
  ];
  for (const term of preferredOrder) {
    const range = AGOGIC_RANGES.find((r) => r.term === term);
    if (range && rounded >= range.minBpm && rounded <= range.maxBpm) {
      return range.term;
    }
  }
  return undefined;
}

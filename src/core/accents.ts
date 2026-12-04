import type { AccentLevel, BeatUnit, TimeSignature } from './types';

export interface AccentPreset {
  label: string;
  pattern: AccentLevel[];
}

export function isCompoundMeter(ts: TimeSignature): boolean {
  return ts.denominator === 8 && ts.numerator >= 6 && ts.numerator % 3 === 0;
}

export function getDefaultBeatUnit(ts: TimeSignature): BeatUnit {
  if (ts.denominator === 2) return 'half';
  if (ts.denominator === 8) return 'eighth';
  return 'quarter';
}

export function getBeatsPerMeasure(ts: TimeSignature, beatUnit: BeatUnit): number {
  if (isCompoundMeter(ts) && beatUnit === 'dotted-quarter') {
    return Math.max(1, Math.floor(ts.numerator / 3));
  }
  return Math.max(1, Math.floor(ts.numerator));
}

function buildGroupedPattern(groups: number[]): AccentLevel[] {
  const pattern: AccentLevel[] = [];
  groups.forEach((groupSize, groupIdx) => {
    for (let i = 0; i < groupSize; i++) {
      if (groupIdx === 0 && i === 0) {
        pattern.push(3);
      } else if (i === 0) {
        pattern.push(2);
      } else {
        pattern.push(1);
      }
    }
  });
  return pattern;
}

export function getAccentPresets(ts: TimeSignature, beatUnit: BeatUnit): AccentPreset[] {
  const beats = getBeatsPerMeasure(ts, beatUnit);

  if (beats === 5) {
    return [
      { label: '3 + 2', pattern: buildGroupedPattern([3, 2]) },
      { label: '2 + 3', pattern: buildGroupedPattern([2, 3]) },
    ];
  }

  if (beats === 6 && ts.denominator === 8) {
    return [
      { label: '3 + 3', pattern: buildGroupedPattern([3, 3]) },
      { label: '2 + 2 + 2', pattern: buildGroupedPattern([2, 2, 2]) },
    ];
  }

  if (beats === 7) {
    return [
      { label: '2 + 2 + 3', pattern: buildGroupedPattern([2, 2, 3]) },
      { label: '3 + 2 + 2', pattern: buildGroupedPattern([3, 2, 2]) },
      { label: '2 + 3 + 2', pattern: buildGroupedPattern([2, 3, 2]) },
    ];
  }

  if (beats === 9 && ts.denominator === 8) {
    return [
      { label: '3 + 3 + 3', pattern: buildGroupedPattern([3, 3, 3]) },
      { label: '2 + 2 + 2 + 3', pattern: buildGroupedPattern([2, 2, 2, 3]) },
    ];
  }

  if (beats === 12 && ts.denominator === 8) {
    return [{ label: '3 + 3 + 3 + 3', pattern: buildGroupedPattern([3, 3, 3, 3]) }];
  }

  return [];
}

export function getDefaultAccentPattern(
  ts: TimeSignature,
  beatUnit: BeatUnit = getDefaultBeatUnit(ts),
): AccentLevel[] {
  const presets = getAccentPresets(ts, beatUnit);
  if (presets.length > 0) {
    return [...presets[0].pattern];
  }

  const beats = getBeatsPerMeasure(ts, beatUnit);
  const pattern: AccentLevel[] = [];
  for (let i = 0; i < beats; i++) {
    if (i === 0) {
      pattern.push(3);
    } else if (beats === 4 && i === 2) {
      pattern.push(2);
    } else {
      pattern.push(1);
    }
  }
  return pattern;
}

export function normalizeAccentPattern(
  pattern: AccentLevel[],
  targetLength: number,
): AccentLevel[] {
  const len = Math.max(1, targetLength);
  const next: AccentLevel[] = [];
  for (let i = 0; i < len; i++) {
    const val = pattern[i];
    if (val === 0 || val === 1 || val === 2 || val === 3) {
      next.push(val);
    } else {
      next.push(i === 0 ? 3 : 1);
    }
  }
  return next;
}

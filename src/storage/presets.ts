import { getDefaultAccentPattern, getDefaultBeatUnit } from '../core/accents';
import { getAgogicForBpm } from '../core/agogic';
import type { PieceRoutine, SectionBlock } from '../core/types';

export function createSectionBlock(
  overrides: Partial<SectionBlock> = {},
): SectionBlock {
  const timeSignature = overrides.timeSignature ?? { numerator: 4, denominator: 4 };
  const beatUnit = overrides.beatUnit ?? getDefaultBeatUnit(timeSignature);
  const bpm = overrides.bpm ?? 100;

  return {
    id: overrides.id ?? crypto.randomUUID(),
    name: overrides.name ?? 'Nueva sección',
    measureCount: overrides.measureCount ?? 8,
    timeSignature,
    beatUnit,
    accentPattern: overrides.accentPattern ?? getDefaultAccentPattern(timeSignature, beatUnit),
    agogicTerm: overrides.agogicTerm ?? getAgogicForBpm(bpm),
    bpm,
    ramp: overrides.ramp ?? { type: 'constant' },
  };
}

export const DEMO_ROUTINE: PieceRoutine = {
  id: 'demo-sonata-ictia',
  version: 1,
  title: 'Promenade — Mussorgsky (Demo)',
  composer: 'Cuadros de una exposición (c. 1–8)',
  countInMeasures: 1,
  sections: [
    createSectionBlock({
      id: 'demo-sec-1',
      name: 'c. 1 (Tema solo)',
      measureCount: 1,
      timeSignature: { numerator: 5, denominator: 4 },
      beatUnit: 'quarter',
      accentPattern: [3, 1, 1, 2, 1],
      agogicTerm: 'Andante',
      bpm: 96,
      ramp: { type: 'constant' },
    }),
    createSectionBlock({
      id: 'demo-sec-2',
      name: 'c. 2',
      measureCount: 1,
      timeSignature: { numerator: 6, denominator: 4 },
      beatUnit: 'quarter',
      accentPattern: [3, 1, 1, 2, 1, 1],
      agogicTerm: 'Andante',
      bpm: 96,
      ramp: { type: 'constant' },
    }),
    createSectionBlock({
      id: 'demo-sec-3',
      name: 'c. 3 (Respuesta)',
      measureCount: 1,
      timeSignature: { numerator: 5, denominator: 4 },
      beatUnit: 'quarter',
      accentPattern: [3, 1, 1, 2, 1],
      agogicTerm: 'Andante',
      bpm: 96,
      ramp: { type: 'constant' },
    }),
    createSectionBlock({
      id: 'demo-sec-4',
      name: 'c. 4',
      measureCount: 1,
      timeSignature: { numerator: 6, denominator: 4 },
      beatUnit: 'quarter',
      accentPattern: [3, 1, 1, 2, 1, 1],
      agogicTerm: 'Andante',
      bpm: 96,
      ramp: { type: 'constant' },
    }),
    createSectionBlock({
      id: 'demo-sec-5',
      name: 'c. 5 (Tutti)',
      measureCount: 1,
      timeSignature: { numerator: 5, denominator: 4 },
      beatUnit: 'quarter',
      accentPattern: [3, 1, 1, 2, 1],
      agogicTerm: 'Andante',
      bpm: 96,
      ramp: { type: 'constant' },
    }),
    createSectionBlock({
      id: 'demo-sec-6',
      name: 'c. 6',
      measureCount: 1,
      timeSignature: { numerator: 6, denominator: 4 },
      beatUnit: 'quarter',
      accentPattern: [3, 1, 1, 2, 1, 1],
      agogicTerm: 'Andante',
      bpm: 96,
      ramp: { type: 'constant' },
    }),
    createSectionBlock({
      id: 'demo-sec-7',
      name: 'c. 7 (Cierre)',
      measureCount: 1,
      timeSignature: { numerator: 5, denominator: 4 },
      beatUnit: 'quarter',
      accentPattern: [3, 1, 1, 2, 1],
      agogicTerm: 'Andante',
      bpm: 96,
      ramp: { type: 'constant' },
    }),
    createSectionBlock({
      id: 'demo-sec-8',
      name: 'c. 8 (Poco rit.)',
      measureCount: 1,
      timeSignature: { numerator: 6, denominator: 4 },
      beatUnit: 'quarter',
      accentPattern: [3, 1, 1, 2, 1, 1],
      agogicTerm: 'Andante',
      bpm: 96,
      ramp: { type: 'linear', targetBpm: 80 },
    }),
  ],
  speedTrainer: {
    enabled: false,
    startSectionId: 'demo-sec-1',
    endSectionId: 'demo-sec-8',
    bpmIncrement: 5,
    loopsPerStep: 2,
    maxBpmOffset: 25,
  },
  gapClick: {
    enabled: false,
    playMeasures: 3,
    muteMeasures: 1,
  },
  updatedAt: 1700000000000,
};

export function createBlankRoutine(title = 'Nueva obra'): PieceRoutine {
  const firstSection = createSectionBlock({ name: 'Sección A', measureCount: 8, bpm: 100 });
  return {
    id: crypto.randomUUID(),
    version: 1,
    title,
    countInMeasures: 1,
    sections: [firstSection],
    speedTrainer: {
      enabled: false,
      startSectionId: firstSection.id,
      endSectionId: firstSection.id,
      bpmIncrement: 5,
      loopsPerStep: 2,
      maxBpmOffset: 30,
    },
    gapClick: {
      enabled: false,
      playMeasures: 3,
      muteMeasures: 1,
    },
    updatedAt: Date.now(),
  };
}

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
  title: 'Estudio Estructural (Demo)',
  composer: 'Repertorio de Práctica',
  countInMeasures: 1,
  sections: [
    createSectionBlock({
      id: 'demo-sec-1',
      name: 'Exposición',
      measureCount: 8,
      timeSignature: { numerator: 4, denominator: 4 },
      beatUnit: 'quarter',
      accentPattern: [3, 1, 2, 1],
      agogicTerm: 'Andante',
      bpm: 92,
      ramp: { type: 'constant' },
    }),
    createSectionBlock({
      id: 'demo-sec-2',
      name: 'Puente Irregular',
      measureCount: 4,
      timeSignature: { numerator: 5, denominator: 4 },
      beatUnit: 'quarter',
      accentPattern: [3, 1, 1, 2, 1],
      agogicTerm: 'Moderato',
      bpm: 112,
      ramp: { type: 'constant' },
    }),
    createSectionBlock({
      id: 'demo-sec-3',
      name: 'Desarrollo',
      measureCount: 8,
      timeSignature: { numerator: 3, denominator: 4 },
      beatUnit: 'quarter',
      accentPattern: [3, 1, 1],
      agogicTerm: 'Allegro',
      bpm: 132,
      ramp: { type: 'constant' },
    }),
    createSectionBlock({
      id: 'demo-sec-4',
      name: 'Coda (Ritardando)',
      measureCount: 4,
      timeSignature: { numerator: 6, denominator: 8 },
      beatUnit: 'eighth',
      accentPattern: [3, 1, 1, 2, 1, 1],
      agogicTerm: 'Allegro',
      bpm: 132,
      ramp: { type: 'linear', targetBpm: 76 },
    }),
  ],
  speedTrainer: {
    enabled: false,
    startSectionId: 'demo-sec-1',
    endSectionId: 'demo-sec-4',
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

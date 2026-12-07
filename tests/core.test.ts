import { describe, expect, it } from 'vitest';
import {
  getAccentPresets,
  getBeatsPerMeasure,
  getDefaultAccentPattern,
  getDefaultBeatUnit,
} from '../src/core/accents';
import { clampBpm, getAgogicForBpm, getDefaultBpmForAgogic } from '../src/core/agogic';
import {
  decodeRoutineFromHash,
  decodeRoutineFromInput,
  encodeRoutineToHash,
  exportRoutineToJson,
  importRoutineFromJson,
} from '../src/core/serialization';
import {
  buildTimeline,
  computeSpeedTrainerOffset,
  resolveSections,
} from '../src/core/timeline';
import type { PieceRoutine } from '../src/core/types';

function makeSampleRoutine(): PieceRoutine {
  return {
    id: 'routine-1',
    version: 1,
    title: 'Sonata de Prueba — Exposición',
    composer: 'L. v. Beethoven',
    countInMeasures: 1,
    sections: [
      {
        id: 'sec-1',
        name: 'Introducción',
        measureCount: 2,
        timeSignature: { numerator: 4, denominator: 4 },
        beatUnit: 'quarter',
        accentPattern: [3, 1, 2, 1],
        agogicTerm: 'Andante',
        bpm: 60,
        ramp: { type: 'constant' },
      },
      {
        id: 'sec-2',
        name: 'Acelerando 5/4',
        measureCount: 2,
        timeSignature: { numerator: 5, denominator: 4 },
        beatUnit: 'quarter',
        accentPattern: [3, 1, 1, 2, 1],
        agogicTerm: 'Allegro',
        bpm: 100,
        ramp: { type: 'linear', targetBpm: 190 },
      },
      {
        id: 'sec-3',
        name: 'Final 6/8',
        measureCount: 1,
        timeSignature: { numerator: 6, denominator: 8 },
        beatUnit: 'eighth',
        accentPattern: [3, 1, 1, 2, 1, 1],
        agogicTerm: 'Adagio',
        bpm: 120,
        ramp: { type: 'constant' },
      },
    ],
    speedTrainer: {
      enabled: false,
      startSectionId: 'sec-1',
      endSectionId: 'sec-3',
      bpmIncrement: 5,
      loopsPerStep: 2,
      maxBpmOffset: 20,
    },
    gapClick: {
      enabled: false,
      playMeasures: 2,
      muteMeasures: 1,
    },
    updatedAt: 1700000000000,
  };
}

describe('agogic & bpm helpers', () => {
  it('clamps BPM to safe bounds', () => {
    expect(clampBpm(5)).toBe(20);
    expect(clampBpm(450)).toBe(300);
    expect(clampBpm(120.4)).toBe(120);
  });

  it('maps between agogic terms and BPM ranges', () => {
    expect(getDefaultBpmForAgogic('Andante')).toBe(92);
    expect(getAgogicForBpm(92)).toBe('Andante');
    expect(getAgogicForBpm(140)).toBe('Allegro');
  });
});

describe('accents & compound meters', () => {
  it('defaults 6/8 to eighth-note subdivision (6 beats, 3+3)', () => {
    const ts = { numerator: 6, denominator: 8 as const };
    const unit = getDefaultBeatUnit(ts);
    expect(unit).toBe('eighth');
    expect(getBeatsPerMeasure(ts, unit)).toBe(6);
    expect(getDefaultAccentPattern(ts, unit)).toEqual([3, 1, 1, 2, 1, 1]);
  });

  it('supports dotted-quarter compound beat mode for 6/8', () => {
    const ts = { numerator: 6, denominator: 8 as const };
    expect(getBeatsPerMeasure(ts, 'dotted-quarter')).toBe(2);
    expect(getDefaultAccentPattern(ts, 'dotted-quarter')).toEqual([3, 1]);
  });

  it('provides irregular presets for 5/4 and 7/8', () => {
    const presets5 = getAccentPresets({ numerator: 5, denominator: 4 }, 'quarter');
    expect(presets5.map((p) => p.label)).toEqual(['3 + 2', '2 + 3']);
    expect(presets5[1].pattern).toEqual([3, 1, 2, 1, 1]);

    const presets7 = getAccentPresets({ numerator: 7, denominator: 8 }, 'eighth');
    expect(presets7[0].pattern).toEqual([3, 1, 2, 1, 2, 1, 1]);
  });
});

describe('timeline & structural sequencing', () => {
  it('calculates chained global measure numbers', () => {
    const routine = makeSampleRoutine();
    const resolved = resolveSections(routine.sections);
    expect(resolved.map((s) => [s.startMeasure, s.endMeasure])).toEqual([
      [1, 2],
      [3, 4],
      [5, 5],
    ]);
  });

  it('builds count-in + constant + linear ramp events with accurate timing', () => {
    const routine = makeSampleRoutine();
    const events = buildTimeline(routine);

    // 1 bar count-in (4) + sec-1 (8) + sec-2 (10) + sec-3 (6) = 28 events
    expect(events).toHaveLength(28);

    // Count-in events
    const countInEvents = events.slice(0, 4);
    expect(countInEvents.every((e) => e.isCountIn && e.measureNumber === 0)).toBe(true);
    expect(countInEvents[0].startTimeSeconds).toBe(0);
    expect(countInEvents[1].startTimeSeconds).toBeCloseTo(1, 5); // 60 BPM = 1s/beat

    // Linear ramp in sec-2: 10 beats from 100 to 190 (+10 BPM per beat)
    const sec2Events = events.filter((e) => e.sectionId === 'sec-2');
    expect(sec2Events).toHaveLength(10);
    expect(sec2Events[0].bpm).toBe(100);
    expect(sec2Events[1].bpm).toBe(110);
    expect(sec2Events[9].bpm).toBe(190);
    expect(sec2Events[0].measureNumber).toBe(3);
    expect(sec2Events[5].measureNumber).toBe(4);
  });

  it('starts from a specific section while preserving global measure numbers', () => {
    const routine = makeSampleRoutine();
    routine.countInMeasures = 0;
    const events = buildTimeline(routine, { startSectionIndex: 2 });
    expect(events).toHaveLength(6);
    expect(events[0].measureNumber).toBe(5);
    expect(events[0].sectionId).toBe('sec-3');
  });

  it('applies Gap Click muting without muting count-in', () => {
    const routine = makeSampleRoutine();
    routine.gapClick = { enabled: true, playMeasures: 2, muteMeasures: 1 };
    const events = buildTimeline(routine);

    // Count-in is never muted
    expect(events.filter((e) => e.isCountIn).every((e) => !e.isMuted)).toBe(true);

    // Measure 1 & 2 (sec-1) audible, Measure 3 (first bar of sec-2) muted, Measure 4 audible
    const m1 = events.filter((e) => !e.isCountIn && e.measureNumber === 1);
    const m3 = events.filter((e) => !e.isCountIn && e.measureNumber === 3);
    const m4 = events.filter((e) => !e.isCountIn && e.measureNumber === 4);

    expect(m1.every((e) => !e.isMuted && e.effectiveAccent === e.accent)).toBe(true);
    expect(m3.every((e) => e.isMuted && e.effectiveAccent === 0)).toBe(true);
    expect(m4.every((e) => !e.isMuted)).toBe(true);
  });

  it('computes Speed Trainer BPM offset capped at maxBpmOffset', () => {
    const config = makeSampleRoutine().speedTrainer;
    config.enabled = true;
    expect(computeSpeedTrainerOffset(config, 0)).toBe(0);
    expect(computeSpeedTrainerOffset(config, 1)).toBe(0);
    expect(computeSpeedTrainerOffset(config, 2)).toBe(5);
    expect(computeSpeedTrainerOffset(config, 4)).toBe(10);
    expect(computeSpeedTrainerOffset(config, 20)).toBe(20); // capped at maxBpmOffset
  });
});

describe('serialization (.json & URL hash)', () => {
  it('round-trips routine via JSON', () => {
    const routine = makeSampleRoutine();
    const json = exportRoutineToJson(routine);
    const imported = importRoutineFromJson(json);
    expect(imported).toEqual(routine);
  });

  it('round-trips routine via compact URL hash preserving UTF-8 accents', () => {
    const routine = makeSampleRoutine();
    const hash = encodeRoutineToHash(routine);
    expect(hash.startsWith('#r=')).toBe(true);
    expect(hash.length).toBeLessThan(220);
    const decoded = decodeRoutineFromHash(hash);
    expect(decoded).not.toBeNull();
    expect(decoded?.title).toBe(routine.title);
    expect(decoded?.composer).toBe(routine.composer);
    expect(decoded?.countInMeasures).toBe(routine.countInMeasures);
    expect(decoded?.sections.map((s) => [s.name, s.measureCount, s.bpm, s.ramp, s.accentPattern])).toEqual(
      routine.sections.map((s) => [s.name, s.measureCount, s.bpm, s.ramp, s.accentPattern]),
    );
  });

  it('decodes full URLs and raw JSON from QR scans', () => {
    const routine = makeSampleRoutine();
    const hash = encodeRoutineToHash(routine);
    const fullUrl = `https://bytoledo.github.io/ictia/${hash}`;
    const decodedFromUrl = decodeRoutineFromInput(fullUrl);
    expect(decodedFromUrl?.title).toBe(routine.title);
    expect(decodedFromUrl?.sections.length).toBe(routine.sections.length);
    expect(decodeRoutineFromInput(exportRoutineToJson(routine))).toEqual(routine);
    expect(decodeRoutineFromInput('invalid')).toBeNull();
  });

  it('rejects malformed JSON or empty sections', () => {
    expect(() => importRoutineFromJson('not json')).toThrow();
    expect(() =>
      importRoutineFromJson(JSON.stringify({ version: 1, id: 'a', title: 'b', sections: [] })),
    ).toThrow();
  });
});

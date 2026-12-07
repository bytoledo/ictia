import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from 'lz-string';
import {
  getBeatsPerMeasure,
  getDefaultAccentPattern,
  getDefaultBeatUnit,
  normalizeAccentPattern,
} from './accents';
import { clampBpm, getAgogicForBpm } from './agogic';
import type {
  AccentLevel,
  BeatDenominator,
  BeatUnit,
  PieceRoutine,
  SectionBlock,
} from './types';

const VALID_DENOMINATORS = new Set<BeatDenominator>([2, 4, 8, 16]);
const VALID_BEAT_UNITS = new Set<BeatUnit>(['quarter', 'dotted-quarter', 'eighth', 'half']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateSection(raw: unknown, index: number): SectionBlock {
  if (!isRecord(raw)) {
    throw new Error(`Sección #${index + 1} inválida.`);
  }
  if (typeof raw.id !== 'string' || !raw.id.trim()) {
    throw new Error(`Sección #${index + 1} sin identificador válido.`);
  }
  if (typeof raw.name !== 'string') {
    throw new Error(`Sección #${index + 1} sin nombre válido.`);
  }
  if (typeof raw.measureCount !== 'number' || !Number.isFinite(raw.measureCount) || raw.measureCount < 1) {
    throw new Error(`Sección "${raw.name}" tiene un número de compases inválido.`);
  }

  if (!isRecord(raw.timeSignature)) {
    throw new Error(`Sección "${raw.name}" sin compás válido.`);
  }
  const num = raw.timeSignature.numerator;
  const den = raw.timeSignature.denominator;
  if (typeof num !== 'number' || !Number.isInteger(num) || num < 1 || num > 32) {
    throw new Error(`Numerador inválido en sección "${raw.name}".`);
  }
  if (typeof den !== 'number' || !VALID_DENOMINATORS.has(den as BeatDenominator)) {
    throw new Error(`Denominador inválido en sección "${raw.name}".`);
  }

  const beatUnit: BeatUnit = VALID_BEAT_UNITS.has(raw.beatUnit as BeatUnit)
    ? (raw.beatUnit as BeatUnit)
    : 'quarter';

  const timeSignature = { numerator: num, denominator: den as BeatDenominator };
  const beats = getBeatsPerMeasure(timeSignature, beatUnit);
  const rawPattern = Array.isArray(raw.accentPattern) ? raw.accentPattern : [];
  const accentPattern = normalizeAccentPattern(rawPattern, beats);

  const bpm = clampBpm(typeof raw.bpm === 'number' ? raw.bpm : 120);

  let ramp: SectionBlock['ramp'] = { type: 'constant' };
  if (isRecord(raw.ramp) && raw.ramp.type === 'linear' && typeof raw.ramp.targetBpm === 'number') {
    ramp = { type: 'linear', targetBpm: clampBpm(raw.ramp.targetBpm) };
  }

  return {
    id: raw.id,
    name: raw.name.trim() || `Sección ${index + 1}`,
    measureCount: Math.floor(raw.measureCount),
    timeSignature,
    beatUnit,
    accentPattern,
    agogicTerm: typeof raw.agogicTerm === 'string' ? (raw.agogicTerm as SectionBlock['agogicTerm']) : undefined,
    bpm,
    ramp,
  };
}

export function validateRoutine(raw: unknown): PieceRoutine {
  if (!isRecord(raw)) {
    throw new Error('El archivo no contiene un objeto de rutina válido.');
  }
  if (raw.version !== 1) {
    throw new Error('Versión de rutina no soportada.');
  }
  if (typeof raw.id !== 'string' || !raw.id.trim()) {
    throw new Error('La rutina no tiene un ID válido.');
  }
  if (typeof raw.title !== 'string' || !raw.title.trim()) {
    throw new Error('La rutina no tiene un título válido.');
  }
  if (!Array.isArray(raw.sections) || raw.sections.length === 0) {
    throw new Error('La rutina debe incluir al menos una sección.');
  }

  const sections = raw.sections.map((s, idx) => validateSection(s, idx));
  const firstId = sections[0].id;
  const lastId = sections[sections.length - 1].id;

  const rawSpeed = isRecord(raw.speedTrainer) ? raw.speedTrainer : {};
  const rawGap = isRecord(raw.gapClick) ? raw.gapClick : {};

  return {
    id: raw.id,
    version: 1,
    title: raw.title.trim(),
    composer: typeof raw.composer === 'string' ? raw.composer.trim() || undefined : undefined,
    countInMeasures:
      typeof raw.countInMeasures === 'number' && Number.isFinite(raw.countInMeasures)
        ? Math.max(0, Math.min(4, Math.floor(raw.countInMeasures)))
        : 1,
    sections,
    speedTrainer: {
      enabled: Boolean(rawSpeed.enabled),
      startSectionId: typeof rawSpeed.startSectionId === 'string' ? rawSpeed.startSectionId : firstId,
      endSectionId: typeof rawSpeed.endSectionId === 'string' ? rawSpeed.endSectionId : lastId,
      bpmIncrement:
        typeof rawSpeed.bpmIncrement === 'number' && Number.isFinite(rawSpeed.bpmIncrement)
          ? Math.max(1, Math.min(40, Math.floor(rawSpeed.bpmIncrement)))
          : 5,
      loopsPerStep:
        typeof rawSpeed.loopsPerStep === 'number' && Number.isFinite(rawSpeed.loopsPerStep)
          ? Math.max(1, Math.min(16, Math.floor(rawSpeed.loopsPerStep)))
          : 2,
      maxBpmOffset:
        typeof rawSpeed.maxBpmOffset === 'number' && Number.isFinite(rawSpeed.maxBpmOffset)
          ? Math.max(0, Math.min(120, Math.floor(rawSpeed.maxBpmOffset)))
          : 30,
    },
    gapClick: {
      enabled: Boolean(rawGap.enabled),
      playMeasures:
        typeof rawGap.playMeasures === 'number' && Number.isFinite(rawGap.playMeasures)
          ? Math.max(1, Math.min(32, Math.floor(rawGap.playMeasures)))
          : 3,
      muteMeasures:
        typeof rawGap.muteMeasures === 'number' && Number.isFinite(rawGap.muteMeasures)
          ? Math.max(1, Math.min(16, Math.floor(rawGap.muteMeasures)))
          : 1,
    },
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
  };
}

export function exportRoutineToJson(routine: PieceRoutine): string {
  return JSON.stringify(routine, null, 2);
}

export function importRoutineFromJson(json: string): PieceRoutine {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error('El texto proporcionado no es un JSON válido.');
  }
  return validateRoutine(parsed);
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

type CompactSection = [
  string, // name
  number, // measureCount
  number, // numerator
  BeatDenominator, // denominator
  number, // bpm
  string?, // accentPattern string e.g. "3121" (omitted if default)
  number?, // targetBpm if linear ramp (0/null if constant)
  string?, // beatUnit code ('q'|'dq'|'e'|'h') if non-default
];

interface CompactRoutinePayload {
  t: string; // title
  c?: string; // composer
  ci?: number; // countInMeasures (omitted if 1)
  s: CompactSection[];
  st?: [number, number, number, number, number]; // [startIdx, endIdx, inc, loops, max]
  gc?: [number, number]; // [playMeasures, muteMeasures]
}

const UNIT_TO_CODE: Record<BeatUnit, string> = {
  quarter: 'q',
  'dotted-quarter': 'dq',
  eighth: 'e',
  half: 'h',
};

const CODE_TO_UNIT: Record<string, BeatUnit> = {
  q: 'quarter',
  dq: 'dotted-quarter',
  e: 'eighth',
  h: 'half',
};

function encodeCompactPayload(routine: PieceRoutine): CompactRoutinePayload {
  const sections: CompactSection[] = routine.sections.map((sec) => {
    const defaultUnit = getDefaultBeatUnit(sec.timeSignature);
    const defaultPat = getDefaultAccentPattern(sec.timeSignature, sec.beatUnit).join('');
    const curPat = sec.accentPattern.join('');
    const hasCustomPat = curPat !== defaultPat;
    const hasRamp = sec.ramp.type === 'linear';
    const hasCustomUnit = sec.beatUnit !== defaultUnit;

    const tuple: CompactSection = [
      sec.name,
      sec.measureCount,
      sec.timeSignature.numerator,
      sec.timeSignature.denominator,
      sec.bpm,
    ];

    if (hasCustomPat || hasRamp || hasCustomUnit) {
      tuple.push(hasCustomPat ? curPat : '');
    }
    if (hasRamp || hasCustomUnit) {
      tuple.push(hasRamp && sec.ramp.type === 'linear' ? sec.ramp.targetBpm : 0);
    }
    if (hasCustomUnit) {
      tuple.push(UNIT_TO_CODE[sec.beatUnit]);
    }
    return tuple;
  });

  const payload: CompactRoutinePayload = {
    t: routine.title,
    s: sections,
  };
  if (routine.composer) payload.c = routine.composer;
  if (routine.countInMeasures !== 1) payload.ci = routine.countInMeasures;

  if (routine.speedTrainer.enabled) {
    const startIdx = Math.max(
      0,
      routine.sections.findIndex((s) => s.id === routine.speedTrainer.startSectionId),
    );
    const endIdx = Math.max(
      startIdx,
      routine.sections.findIndex((s) => s.id === routine.speedTrainer.endSectionId),
    );
    payload.st = [
      startIdx,
      endIdx,
      routine.speedTrainer.bpmIncrement,
      routine.speedTrainer.loopsPerStep,
      routine.speedTrainer.maxBpmOffset,
    ];
  }

  if (routine.gapClick.enabled) {
    payload.gc = [routine.gapClick.playMeasures, routine.gapClick.muteMeasures];
  }

  return payload;
}

function expandCompactPayload(raw: CompactRoutinePayload): PieceRoutine {
  const sections: SectionBlock[] = raw.s.map((tuple, idx) => {
    const [name, measureCount, numerator, denominator, bpm, patStr, targetBpm, unitCode] = tuple;
    const ts = { numerator, denominator };
    const beatUnit = (unitCode && CODE_TO_UNIT[unitCode]) || getDefaultBeatUnit(ts);
    const beats = getBeatsPerMeasure(ts, beatUnit);
    const accentPattern: AccentLevel[] = patStr
      ? normalizeAccentPattern(
          patStr.split('').map((ch) => Number(ch) as AccentLevel),
          beats,
        )
      : getDefaultAccentPattern(ts, beatUnit);

    return {
      id: `sec-${idx + 1}`,
      name: name || `Sección ${idx + 1}`,
      measureCount: Math.max(1, Math.floor(measureCount)),
      timeSignature: ts,
      beatUnit,
      accentPattern,
      agogicTerm: getAgogicForBpm(bpm),
      bpm: clampBpm(bpm),
      ramp:
        typeof targetBpm === 'number' && targetBpm > 0
          ? { type: 'linear', targetBpm: clampBpm(targetBpm) }
          : { type: 'constant' },
    };
  });

  const firstId = sections[0]?.id ?? 'sec-1';
  const lastId = sections[sections.length - 1]?.id ?? firstId;

  return validateRoutine({
    id: 'shared-routine',
    version: 1,
    title: raw.t,
    composer: raw.c,
    countInMeasures: raw.ci ?? 1,
    sections,
    speedTrainer: raw.st
      ? {
          enabled: true,
          startSectionId: sections[raw.st[0]]?.id ?? firstId,
          endSectionId: sections[raw.st[1]]?.id ?? lastId,
          bpmIncrement: raw.st[2],
          loopsPerStep: raw.st[3],
          maxBpmOffset: raw.st[4],
        }
      : {
          enabled: false,
          startSectionId: firstId,
          endSectionId: lastId,
          bpmIncrement: 5,
          loopsPerStep: 2,
          maxBpmOffset: 30,
        },
    gapClick: raw.gc
      ? { enabled: true, playMeasures: raw.gc[0], muteMeasures: raw.gc[1] }
      : { enabled: false, playMeasures: 3, muteMeasures: 1 },
    updatedAt: Date.now(),
  });
}

export function encodeRoutineToHash(routine: PieceRoutine): string {
  const compactJson = JSON.stringify(encodeCompactPayload(routine));
  return `#r=${compressToEncodedURIComponent(compactJson)}`;
}

export function decodeRoutineFromHash(hash: string): PieceRoutine | null {
  const cleaned = hash.startsWith('#') ? hash.slice(1) : hash;
  const params = new URLSearchParams(cleaned);
  const payload = params.get('r');
  if (!payload) return null;

  try {
    const decompressed = decompressFromEncodedURIComponent(payload);
    if (decompressed) {
      const parsed: unknown = JSON.parse(decompressed);
      if (isRecord(parsed) && Array.isArray(parsed.s) && typeof parsed.t === 'string') {
        return expandCompactPayload(parsed as unknown as CompactRoutinePayload);
      }
      return validateRoutine(parsed);
    }
  } catch {
    // Fallback to legacy Base64URL
  }

  try {
    const bytes = fromBase64Url(payload);
    const json = new TextDecoder().decode(bytes);
    return importRoutineFromJson(json);
  } catch {
    return null;
  }
}

/**
 * Decodes a routine from a scanned QR payload (full URL, #r=... hash, or raw JSON).
 */
export function decodeRoutineFromInput(rawText: string): PieceRoutine | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  const hashIndex = trimmed.indexOf('#r=');
  if (hashIndex >= 0) {
    return decodeRoutineFromHash(trimmed.slice(hashIndex));
  }

  if (trimmed.startsWith('r=')) {
    return decodeRoutineFromHash(`#${trimmed}`);
  }

  try {
    return importRoutineFromJson(trimmed);
  } catch {
    return null;
  }
}

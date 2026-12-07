import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from 'lz-string';
import { getBeatsPerMeasure, normalizeAccentPattern } from './accents';
import { clampBpm, getAgogicForBpm } from './agogic';
import type { AccentLevel, BeatDenominator, BeatUnit, PieceRoutine, SectionBlock } from './types';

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

const UNIT_TO_CODE: Record<BeatUnit, number> = {
  quarter: 0,
  'dotted-quarter': 1,
  eighth: 2,
  half: 3,
};
const CODE_TO_UNIT: BeatUnit[] = ['quarter', 'dotted-quarter', 'eighth', 'half'];

type CompactSection = [
  string, // name
  number, // measureCount
  number, // numerator
  BeatDenominator, // denominator
  number, // beatUnit code
  string, // accentPattern e.g. "3121"
  number, // bpm
  number, // 0 = constant, >0 = linear targetBpm
];

type CompactRoutineV2 = [
  2, // wire version
  string, // title
  number, // countInMeasures
  CompactSection[],
  [number, number, number, number, number] | 0, // speedTrainer [startIdx, endIdx, inc, loops, max] or 0
  [number, number] | 0, // gapClick [play, mute] or 0
];

function toCompactWire(routine: PieceRoutine): CompactRoutineV2 {
  const sections: CompactSection[] = routine.sections.map((s) => [
    s.name,
    s.measureCount,
    s.timeSignature.numerator,
    s.timeSignature.denominator,
    UNIT_TO_CODE[s.beatUnit] ?? 0,
    s.accentPattern.join(''),
    s.bpm,
    s.ramp.type === 'linear' ? s.ramp.targetBpm : 0,
  ]);

  const startIdx = Math.max(
    0,
    routine.sections.findIndex((s) => s.id === routine.speedTrainer.startSectionId),
  );
  const endIdx = Math.max(
    startIdx,
    routine.sections.findIndex((s) => s.id === routine.speedTrainer.endSectionId),
  );

  return [
    2,
    routine.title,
    routine.countInMeasures,
    sections,
    routine.speedTrainer.enabled
      ? [
          startIdx,
          endIdx,
          routine.speedTrainer.bpmIncrement,
          routine.speedTrainer.loopsPerStep,
          routine.speedTrainer.maxBpmOffset,
        ]
      : 0,
    routine.gapClick.enabled
      ? [routine.gapClick.playMeasures, routine.gapClick.muteMeasures]
      : 0,
  ];
}

function fromCompactWire(raw: unknown): PieceRoutine | null {
  if (!Array.isArray(raw) || raw[0] !== 2) return null;
  const [, title, countIn, rawSections, rawSpeed, rawGap] = raw as CompactRoutineV2;
  if (typeof title !== 'string' || !Array.isArray(rawSections) || rawSections.length === 0) {
    return null;
  }

  const sections: SectionBlock[] = rawSections.map((sec, idx) => {
    const [name, measureCount, num, den, unitCode, accentStr, bpm, targetBpm] = sec;
    const beatUnit = CODE_TO_UNIT[unitCode] ?? 'quarter';
    const ts = {
      numerator: Math.max(1, Math.min(32, Math.floor(num))),
      denominator: VALID_DENOMINATORS.has(den) ? den : (4 as BeatDenominator),
    };
    const beats = getBeatsPerMeasure(ts, beatUnit);
    const parsedAccents = String(accentStr)
      .split('')
      .map((ch) => Number(ch) as AccentLevel);
    const safeBpm = clampBpm(bpm);

    return {
      id: `sec-${idx + 1}`,
      name: String(name).trim() || `Sección ${idx + 1}`,
      measureCount: Math.max(1, Math.floor(measureCount)),
      timeSignature: ts,
      beatUnit,
      accentPattern: normalizeAccentPattern(parsedAccents, beats),
      agogicTerm: getAgogicForBpm(safeBpm),
      bpm: safeBpm,
      ramp: targetBpm > 0 ? { type: 'linear', targetBpm: clampBpm(targetBpm) } : { type: 'constant' },
    };
  });

  const firstId = sections[0].id;
  const lastId = sections[sections.length - 1].id;

  return {
    id: crypto.randomUUID(),
    version: 1,
    title: title.trim() || 'Obra importada',
    countInMeasures: Math.max(0, Math.min(4, Math.floor(countIn))),
    sections,
    speedTrainer: Array.isArray(rawSpeed)
      ? {
          enabled: true,
          startSectionId: sections[rawSpeed[0]]?.id ?? firstId,
          endSectionId: sections[rawSpeed[1]]?.id ?? lastId,
          bpmIncrement: rawSpeed[2],
          loopsPerStep: rawSpeed[3],
          maxBpmOffset: rawSpeed[4],
        }
      : {
          enabled: false,
          startSectionId: firstId,
          endSectionId: lastId,
          bpmIncrement: 5,
          loopsPerStep: 2,
          maxBpmOffset: 30,
        },
    gapClick: Array.isArray(rawGap)
      ? { enabled: true, playMeasures: rawGap[0], muteMeasures: rawGap[1] }
      : { enabled: false, playMeasures: 3, muteMeasures: 1 },
    updatedAt: Date.now(),
  };
}

export function encodeRoutineToHash(routine: PieceRoutine): string {
  const compact = toCompactWire(routine);
  return `#r=${compressToEncodedURIComponent(JSON.stringify(compact))}`;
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
      const v2 = fromCompactWire(parsed);
      if (v2) return v2;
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

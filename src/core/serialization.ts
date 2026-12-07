import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from 'lz-string';
import { getBeatsPerMeasure, normalizeAccentPattern } from './accents';
import { clampBpm } from './agogic';
import type { BeatDenominator, BeatUnit, PieceRoutine, SectionBlock } from './types';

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

export function encodeRoutineToHash(routine: PieceRoutine): string {
  const json = JSON.stringify(routine);
  return `#r=${compressToEncodedURIComponent(json)}`;
}

export function decodeRoutineFromHash(hash: string): PieceRoutine | null {
  const cleaned = hash.startsWith('#') ? hash.slice(1) : hash;
  const params = new URLSearchParams(cleaned);
  const payload = params.get('r');
  if (!payload) return null;

  try {
    const decompressed = decompressFromEncodedURIComponent(payload);
    if (decompressed) {
      return importRoutineFromJson(decompressed);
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

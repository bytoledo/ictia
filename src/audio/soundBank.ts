import type { AccentLevel } from '../core/types';

export type SoundTimbre = 'digital' | 'woodblock' | 'soft';

interface TimbreSpec {
  frequencies: Record<1 | 2 | 3, number>;
  gains: Record<1 | 2 | 3, number>;
  decaySeconds: number;
  waveform: OscillatorType;
}

const TIMBRE_SPECS: Record<SoundTimbre, TimbreSpec> = {
  digital: {
    frequencies: { 3: 1500, 2: 1120, 1: 880 },
    gains: { 3: 0.9, 2: 0.65, 1: 0.42 },
    decaySeconds: 0.045,
    waveform: 'sine',
  },
  woodblock: {
    frequencies: { 3: 1180, 2: 920, 1: 740 },
    gains: { 3: 0.95, 2: 0.7, 1: 0.45 },
    decaySeconds: 0.06,
    waveform: 'triangle',
  },
  soft: {
    frequencies: { 3: 720, 2: 560, 1: 440 },
    gains: { 3: 0.8, 2: 0.55, 1: 0.35 },
    decaySeconds: 0.075,
    waveform: 'sine',
  },
};

/**
 * Schedules a single procedural metronome click at an exact Web Audio timestamp.
 */
export function scheduleClick(
  ctx: AudioContext,
  destination: AudioNode,
  time: number,
  accent: AccentLevel,
  timbre: SoundTimbre,
  isCountIn = false,
): void {
  if (accent === 0) return;

  const spec = TIMBRE_SPECS[timbre];
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  const baseFreq = spec.frequencies[accent];
  const freq = isCountIn ? baseFreq * 1.12 : baseFreq;
  const peakGain = spec.gains[accent];

  osc.type = spec.waveform;
  osc.frequency.setValueAtTime(freq, time);
  if (timbre === 'woodblock') {
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, time + spec.decaySeconds);
  }

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(peakGain, time + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + spec.decaySeconds);

  osc.connect(gain);
  gain.connect(destination);

  osc.start(time);
  osc.stop(time + spec.decaySeconds + 0.01);
}

import type { AccentLevel } from '../core/types';

export type SoundTimbre = 'mechanical' | 'woodblock' | 'soft' | 'digital';

const noiseBufferCache = new WeakMap<AudioContext, AudioBuffer>();

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const existing = noiseBufferCache.get(ctx);
  if (existing) return existing;

  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.025));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    // Exponentially decaying noise burst for natural transient attack
    const env = Math.exp(-i / (ctx.sampleRate * 0.004));
    data[i] = (Math.random() * 2 - 1) * env;
  }
  noiseBufferCache.set(ctx, buffer);
  return buffer;
}

function playWoodStrike(
  ctx: AudioContext,
  destination: AudioNode,
  time: number,
  bodyFreq: number,
  filterFreq: number,
  gainLevel: number,
): void {
  // 1. Short filtered noise transient (wooden hammer/escapement click)
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, time);
  filter.Q.setValueAtTime(2.6, time);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.0001, time);
  noiseGain.gain.linearRampToValueAtTime(gainLevel * 0.75, time + 0.0015);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.018);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(destination);
  noise.start(time);
  noise.stop(time + 0.024);

  // 2. Warm hollow wood-box resonance
  const osc = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(bodyFreq, time);
  osc.frequency.exponentialRampToValueAtTime(bodyFreq * 0.48, time + 0.032);

  bodyGain.gain.setValueAtTime(0.0001, time);
  bodyGain.gain.linearRampToValueAtTime(gainLevel * 0.42, time + 0.002);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.038);

  osc.connect(bodyGain);
  bodyGain.connect(destination);
  osc.start(time);
  osc.stop(time + 0.045);
}

function playMechanicalBell(
  ctx: AudioContext,
  destination: AudioNode,
  time: number,
  fundamentalHz: number,
  masterLevel: number,
): void {
  // Warm brass metronome bell partials (fundamental + soft metallic overtones)
  const partials: ReadonlyArray<{ ratio: number; gain: number; decay: number }> = [
    { ratio: 1.0, gain: 0.38, decay: 0.28 },
    { ratio: 2.0, gain: 0.14, decay: 0.13 },
    { ratio: 2.76, gain: 0.065, decay: 0.08 },
    { ratio: 3.92, gain: 0.025, decay: 0.05 },
  ];

  for (const p of partials) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(fundamentalHz * p.ratio, time);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(masterLevel * p.gain, time + 0.0025);
    g.gain.exponentialRampToValueAtTime(0.0001, time + p.decay);

    osc.connect(g);
    g.connect(destination);
    osc.start(time);
    osc.stop(time + p.decay + 0.015);
  }
}

function playFeltPulse(
  ctx: AudioContext,
  destination: AudioNode,
  time: number,
  accent: 1 | 2 | 3,
): void {
  const freqMap: Record<1 | 2 | 3, number> = { 3: 520, 2: 410, 1: 330 };
  const gainMap: Record<1 | 2 | 3, number> = { 3: 0.72, 2: 0.5, 1: 0.34 };

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freqMap[accent], time);
  osc.frequency.exponentialRampToValueAtTime(freqMap[accent] * 0.58, time + 0.065);

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(gainMap[accent], time + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.075);

  osc.connect(gain);
  gain.connect(destination);
  osc.start(time);
  osc.stop(time + 0.085);
}

function playDigitalClick(
  ctx: AudioContext,
  destination: AudioNode,
  time: number,
  accent: 1 | 2 | 3,
  isCountIn: boolean,
): void {
  const freqMap: Record<1 | 2 | 3, number> = { 3: 1420, 2: 1080, 1: 840 };
  const gainMap: Record<1 | 2 | 3, number> = { 3: 0.78, 2: 0.55, 1: 0.36 };
  const freq = isCountIn ? freqMap[accent] * 1.12 : freqMap[accent];

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, time);

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(gainMap[accent], time + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.042);

  osc.connect(gain);
  gain.connect(destination);
  osc.start(time);
  osc.stop(time + 0.05);
}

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

  // Subtle +/- 2% organic variation so long practice sessions feel less robotic
  const microVar = 0.98 + Math.random() * 0.04;

  if (timbre === 'mechanical') {
    if (accent === 3 && !isCountIn) {
      playWoodStrike(ctx, destination, time, 420, 1550, 0.55 * microVar);
      playMechanicalBell(ctx, destination, time, 1046.5, 0.92 * microVar);
    } else if (accent === 3 && isCountIn) {
      playWoodStrike(ctx, destination, time, 540, 1780, 0.75 * microVar);
    } else if (accent === 2) {
      playWoodStrike(ctx, destination, time, 460, 1520, 0.72 * microVar);
    } else {
      playWoodStrike(ctx, destination, time, 340, 1180, 0.52 * microVar);
    }
    return;
  }

  if (timbre === 'woodblock') {
    const pitchBoost = isCountIn ? 1.15 : 1;
    if (accent === 3) {
      playWoodStrike(ctx, destination, time, 560 * pitchBoost, 1850, 0.9 * microVar);
    } else if (accent === 2) {
      playWoodStrike(ctx, destination, time, 440 * pitchBoost, 1480, 0.68 * microVar);
    } else {
      playWoodStrike(ctx, destination, time, 330 * pitchBoost, 1150, 0.48 * microVar);
    }
    return;
  }

  if (timbre === 'soft') {
    playFeltPulse(ctx, destination, time, accent);
    return;
  }

  playDigitalClick(ctx, destination, time, accent, isCountIn);
}

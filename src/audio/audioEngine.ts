import { buildTimeline, computeSpeedTrainerOffset } from '../core/timeline';
import type { PieceRoutine, TimelineBeatEvent } from '../core/types';
import type { WorkerInboundMessage, WorkerOutboundMessage } from './scheduler.worker';
import {
  preloadSoundSamples,
  scheduleClick,
  type SoundTimbre,
} from './soundBank';

const LOOKAHEAD_SECONDS = 0.1;
const WORKER_INTERVAL_MS = 25;

export type AudioEngineStatus = 'idle' | 'playing' | 'interrupted';

export interface VisualBeatFrame {
  audioTime: number;
  event: TimelineBeatEvent;
  speedTrainerOffset: number;
  loopNumber: number;
}

export interface StartPlaybackOptions {
  startSectionIndex?: number;
  loopSectionIndex?: number;
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private worker: Worker | null = null;
  private fallbackTimer: number | null = null;

  private status: AudioEngineStatus = 'idle';
  private volume = 0.85;
  private timbre: SoundTimbre = 'mechanical';

  private activeRoutine: PieceRoutine | null = null;
  private events: TimelineBeatEvent[] = [];
  private nextEventIndex = 0;
  private cycleAnchorTime = 0;
  private completedLoops = 0;
  private currentSpeedOffset = 0;
  private startOptions: StartPlaybackOptions = {};

  private visualQueue: VisualBeatFrame[] = [];
  private onStatusChange?: (status: AudioEngineStatus) => void;
  private onEnded?: () => void;

  constructor(callbacks?: {
    onStatusChange?: (status: AudioEngineStatus) => void;
    onEnded?: () => void;
  }) {
    this.onStatusChange = callbacks?.onStatusChange;
    this.onEnded = callbacks?.onEnded;
  }

  private ensureAudioSessionPlayback(): void {
    try {
      const nav = navigator as unknown as {
        audioSession?: { type: string };
      };
      if (nav.audioSession && nav.audioSession.type !== 'playback') {
        nav.audioSession.type = 'playback';
      }
    } catch {
      // Ignore on browsers without AudioSession API
    }
  }

  private ensureContext(): AudioContext {
    this.ensureAudioSessionPlayback();
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);

      this.ctx.onstatechange = () => {
        if (!this.ctx) return;
        const state = this.ctx.state as string;
        if (this.status === 'playing' && (state === 'suspended' || state === 'interrupted')) {
          this.setStatus('interrupted');
        }
      };
    }
    return this.ctx;
  }

  /**
   * Unlocks Web Audio on iOS/iPadOS Safari synchronously inside a user tap/click gesture.
   */
  async unlock(): Promise<void> {
    const ctx = this.ensureContext();
    const resumePromise = ctx.state !== 'running' ? ctx.resume() : Promise.resolve();

    // Play a 1-sample silent buffer synchronously within the gesture to unlock iOS hardware
    const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);

    await resumePromise;
  }

  private ensureWorker(): void {
    if (this.worker || this.fallbackTimer !== null) return;
    if (typeof Worker !== 'undefined') {
      this.worker = new Worker(new URL('./scheduler.worker.ts', import.meta.url), {
        type: 'module',
      });
      this.worker.onmessage = (event: MessageEvent<WorkerOutboundMessage>) => {
        if (event.data.type === 'tick') {
          this.schedulerTick();
        }
      };
    }
  }

  private startClock(): void {
    this.ensureWorker();
    if (this.worker) {
      this.worker.postMessage({
        type: 'start',
        intervalMs: WORKER_INTERVAL_MS,
      } satisfies WorkerInboundMessage);
    } else {
      this.fallbackTimer = window.setInterval(() => this.schedulerTick(), WORKER_INTERVAL_MS);
    }
  }

  private stopClock(): void {
    if (this.worker) {
      this.worker.postMessage({ type: 'stop' } satisfies WorkerInboundMessage);
    }
    if (this.fallbackTimer !== null) {
      window.clearInterval(this.fallbackTimer);
      this.fallbackTimer = null;
    }
  }

  private setStatus(next: AudioEngineStatus): void {
    this.status = next;
    this.onStatusChange?.(next);
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.015);
    }
  }

  setTimbre(timbre: SoundTimbre): void {
    this.timbre = timbre;
  }

  /**
   * Updates the active routine in place so the next loop cycle picks up
   * live BPM, meter, or accent changes without interrupting playback.
   */
  updateLiveRoutine(routine: PieceRoutine): void {
    this.activeRoutine = routine;
  }

  getStatus(): AudioEngineStatus {
    return this.status;
  }

  async start(routine: PieceRoutine, options: StartPlaybackOptions = {}): Promise<void> {
    await this.unlock();
    const ctx = this.ensureContext();
    await preloadSoundSamples(ctx);

    this.activeRoutine = routine;
    this.startOptions = options;
    this.completedLoops = 0;
    this.visualQueue = [];
    this.buildCycleEvents(true);

    if (this.events.length === 0) {
      this.stop();
      return;
    }

    this.cycleAnchorTime = ctx.currentTime + 0.08;
    this.nextEventIndex = 0;
    this.setStatus('playing');
    this.schedulerTick();
    this.startClock();
  }

  async resumeFromInterruption(): Promise<void> {
    if (!this.activeRoutine) return;
    await this.unlock();
    if (this.status === 'interrupted') {
      this.setStatus('playing');
      this.schedulerTick();
    }
  }

  stop(): void {
    this.stopClock();
    this.events = [];
    this.visualQueue = [];
    this.nextEventIndex = 0;
    this.setStatus('idle');
  }

  private buildCycleEvents(includeCountIn: boolean): void {
    if (!this.activeRoutine) return;
    const routine = this.activeRoutine;

    if (routine.speedTrainer.enabled) {
      const startIdx = routine.sections.findIndex(
        (s) => s.id === routine.speedTrainer.startSectionId,
      );
      const endIdx = routine.sections.findIndex(
        (s) => s.id === routine.speedTrainer.endSectionId,
      );
      const safeStart = startIdx >= 0 ? startIdx : 0;
      const safeEnd = endIdx >= safeStart ? endIdx : routine.sections.length - 1;
      this.currentSpeedOffset = computeSpeedTrainerOffset(
        routine.speedTrainer,
        this.completedLoops,
      );

      this.events = buildTimeline(routine, {
        startSectionIndex: safeStart,
        endSectionIndex: safeEnd,
        bpmOffset: this.currentSpeedOffset,
        includeCountIn,
      });
      return;
    }

    this.currentSpeedOffset = 0;
    if (this.startOptions.loopSectionIndex !== undefined) {
      this.events = buildTimeline(routine, {
        startSectionIndex: this.startOptions.loopSectionIndex,
        endSectionIndex: this.startOptions.loopSectionIndex,
        includeCountIn,
      });
      return;
    }

    this.events = buildTimeline(routine, {
      startSectionIndex: this.startOptions.startSectionIndex ?? 0,
      includeCountIn,
    });
  }

  private schedulerTick(): void {
    if (this.status !== 'playing' || !this.ctx || !this.masterGain || !this.activeRoutine) {
      return;
    }

    const horizon = this.ctx.currentTime + LOOKAHEAD_SECONDS;

    while (this.nextEventIndex < this.events.length) {
      const ev = this.events[this.nextEventIndex];
      const eventAudioTime = this.cycleAnchorTime + ev.startTimeSeconds;

      if (eventAudioTime > horizon) {
        break;
      }

      if (eventAudioTime >= this.ctx.currentTime - 0.05) {
        scheduleClick(
          this.ctx,
          this.masterGain,
          eventAudioTime,
          ev.effectiveAccent,
          this.timbre,
          ev.isCountIn,
        );
        this.visualQueue.push({
          audioTime: eventAudioTime,
          event: ev,
          speedTrainerOffset: this.currentSpeedOffset,
          loopNumber: this.completedLoops + 1,
        });
      }

      this.nextEventIndex++;

      // End of current timeline cycle
      if (this.nextEventIndex >= this.events.length) {
        const shouldLoop =
          this.activeRoutine.speedTrainer.enabled ||
          this.startOptions.loopSectionIndex !== undefined;

        if (shouldLoop) {
          const cycleDuration = ev.startTimeSeconds + ev.durationSeconds;
          this.cycleAnchorTime += cycleDuration;
          this.completedLoops++;
          this.nextEventIndex = 0;
          this.buildCycleEvents(false);
        } else {
          // Schedule natural completion slightly after the last beat finishes
          const finishDelayMs = Math.max(
            50,
            (eventAudioTime + ev.durationSeconds - this.ctx.currentTime) * 1000,
          );
          this.stopClock();
          window.setTimeout(() => {
            if (this.status === 'playing') {
              this.stop();
              this.onEnded?.();
            }
          }, finishDelayMs);
          break;
        }
      }
    }
  }

  /**
   * Returns the latest beat whose scheduled audio time has been reached.
   * Called from requestAnimationFrame in the UI layer.
   */
  getCurrentVisualFrame(): VisualBeatFrame | null {
    if (!this.ctx || this.visualQueue.length === 0) return null;
    const now = this.ctx.currentTime;
    let latest: VisualBeatFrame | null = null;

    while (this.visualQueue.length > 0 && this.visualQueue[0].audioTime <= now) {
      latest = this.visualQueue.shift() ?? null;
    }

    return latest;
  }

  dispose(): void {
    this.stop();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

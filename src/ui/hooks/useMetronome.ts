import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AudioEngine,
  type AudioEngineStatus,
  type StartPlaybackOptions,
  type VisualBeatFrame,
} from '../../audio/audioEngine';
import type { SoundTimbre } from '../../audio/soundBank';
import type { PieceRoutine } from '../../core/types';

export interface UseMetronomeResult {
  status: AudioEngineStatus;
  currentFrame: VisualBeatFrame | null;
  start: (routine: PieceRoutine, options?: StartPlaybackOptions) => Promise<void>;
  stop: () => void;
  resume: () => Promise<void>;
  setVolume: (volume: number) => void;
  setTimbre: (timbre: SoundTimbre) => void;
  updateLiveRoutine: (routine: PieceRoutine) => void;
}

export function useMetronome(): UseMetronomeResult {
  const [status, setStatus] = useState<AudioEngineStatus>('idle');
  const [currentFrame, setCurrentFrame] = useState<VisualBeatFrame | null>(null);
  const engineRef = useRef<AudioEngine | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const engine = new AudioEngine({
      onStatusChange: (nextStatus) => {
        setStatus(nextStatus);
        if (nextStatus === 'idle') {
          setCurrentFrame(null);
        }
      },
    });
    engineRef.current = engine;

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (status !== 'playing') {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const poll = () => {
      const frame = engineRef.current?.getCurrentVisualFrame();
      if (frame) {
        setCurrentFrame(frame);
      }
      rafRef.current = requestAnimationFrame(poll);
    };

    rafRef.current = requestAnimationFrame(poll);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [status]);

  const start = useCallback(async (routine: PieceRoutine, options?: StartPlaybackOptions) => {
    setCurrentFrame(null);
    await engineRef.current?.start(routine, options);
  }, []);

  const stop = useCallback(() => {
    engineRef.current?.stop();
    setCurrentFrame(null);
  }, []);

  const resume = useCallback(async () => {
    await engineRef.current?.resumeFromInterruption();
  }, []);

  const setVolume = useCallback((volume: number) => {
    engineRef.current?.setVolume(volume);
  }, []);

  const setTimbre = useCallback((timbre: SoundTimbre) => {
    engineRef.current?.setTimbre(timbre);
  }, []);

  const updateLiveRoutine = useCallback((routine: PieceRoutine) => {
    engineRef.current?.updateLiveRoutine(routine);
  }, []);

  return {
    status,
    currentFrame,
    start,
    stop,
    resume,
    setVolume,
    setTimbre,
    updateLiveRoutine,
  };
}

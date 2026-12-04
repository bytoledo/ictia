import { getBeatsPerMeasure, normalizeAccentPattern } from './accents';
import { clampBpm } from './agogic';
import type {
  GapClickConfig,
  PieceRoutine,
  ResolvedSectionBlock,
  SectionBlock,
  SpeedTrainerConfig,
  TimelineBeatEvent,
} from './types';

export interface BuildTimelineOptions {
  startSectionIndex?: number;
  endSectionIndex?: number;
  bpmOffset?: number;
  includeCountIn?: boolean;
}

/**
 * Computes 1-based global measure ranges (startMeasure..endMeasure) for chained sections.
 */
export function resolveSections(sections: SectionBlock[]): ResolvedSectionBlock[] {
  let cursor = 1;
  return sections.map((section, sectionIndex) => {
    const safeMeasureCount = Math.max(1, Math.floor(section.measureCount));
    const startMeasure = cursor;
    const endMeasure = cursor + safeMeasureCount - 1;
    cursor = endMeasure + 1;
    return {
      ...section,
      measureCount: safeMeasureCount,
      sectionIndex,
      startMeasure,
      endMeasure,
    };
  });
}

function isMeasureMutedByGapClick(
  playIndexZeroBased: number,
  gapClick: GapClickConfig,
): boolean {
  if (!gapClick.enabled) return false;
  const play = Math.max(1, Math.floor(gapClick.playMeasures));
  const mute = Math.max(0, Math.floor(gapClick.muteMeasures));
  if (mute === 0) return false;
  const cycle = play + mute;
  return playIndexZeroBased % cycle >= play;
}

/**
 * Computes the BPM offset for Speed Trainer after `completedLoops` iterations.
 */
export function computeSpeedTrainerOffset(
  config: SpeedTrainerConfig,
  completedLoops: number,
): number {
  if (!config.enabled || completedLoops <= 0) return 0;
  const loopsPerStep = Math.max(1, Math.floor(config.loopsPerStep));
  const steps = Math.floor(completedLoops / loopsPerStep);
  const rawOffset = steps * config.bpmIncrement;
  return Math.min(Math.max(0, config.maxBpmOffset), Math.max(0, rawOffset));
}

/**
 * Expands a routine (or a slice of sections) into a deterministic sequence of beat events
 * with exact timestamps, pulse-by-pulse tempo ramp interpolation, and Gap Click muting.
 */
export function buildTimeline(
  routine: PieceRoutine,
  options: BuildTimelineOptions = {},
): TimelineBeatEvent[] {
  const resolved = resolveSections(routine.sections);
  if (resolved.length === 0) return [];

  const startIdx = Math.min(
    resolved.length - 1,
    Math.max(0, options.startSectionIndex ?? 0),
  );
  const endIdx = Math.min(
    resolved.length - 1,
    Math.max(startIdx, options.endSectionIndex ?? resolved.length - 1),
  );
  const bpmOffset = options.bpmOffset ?? 0;
  const includeCountIn = options.includeCountIn ?? true;

  const events: TimelineBeatEvent[] = [];
  let currentTime = 0;
  let eventIndex = 0;

  // 1. Optional count-in using the starting section's meter, accents, and initial BPM
  const countInMeasures = includeCountIn ? Math.max(0, Math.floor(routine.countInMeasures)) : 0;
  if (countInMeasures > 0) {
    const firstSection = resolved[startIdx];
    const beatsPerMeasure = getBeatsPerMeasure(firstSection.timeSignature, firstSection.beatUnit);
    const pattern = normalizeAccentPattern(firstSection.accentPattern, beatsPerMeasure);
    const countInBpm = clampBpm(firstSection.bpm + bpmOffset);
    const durationSeconds = 60 / countInBpm;

    for (let m = 0; m < countInMeasures; m++) {
      for (let b = 0; b < beatsPerMeasure; b++) {
        const accent = pattern[b];
        events.push({
          eventIndex: eventIndex++,
          sectionId: firstSection.id,
          sectionIndex: firstSection.sectionIndex,
          sectionName: firstSection.name,
          measureNumber: m - countInMeasures + 1, // e.g. -1, 0 for 2-bar count-in
          measureInSection: m + 1,
          beatInMeasure: b + 1,
          beatsPerMeasure,
          accent,
          effectiveAccent: accent,
          bpm: countInBpm,
          durationSeconds,
          startTimeSeconds: currentTime,
          isCountIn: true,
          isMuted: false,
        });
        currentTime += durationSeconds;
      }
    }
  }

  // 2. Main sections
  let playedMeasureCounter = 0;

  for (let sIdx = startIdx; sIdx <= endIdx; sIdx++) {
    const section = resolved[sIdx];
    const beatsPerMeasure = getBeatsPerMeasure(section.timeSignature, section.beatUnit);
    const pattern = normalizeAccentPattern(section.accentPattern, beatsPerMeasure);
    const totalBeatsInSection = section.measureCount * beatsPerMeasure;
    const startBpm = clampBpm(section.bpm + bpmOffset);
    const endBpm =
      section.ramp.type === 'linear'
        ? clampBpm(section.ramp.targetBpm + bpmOffset)
        : startBpm;

    let beatInSection = 0;

    for (let m = 0; m < section.measureCount; m++) {
      const isMuted = isMeasureMutedByGapClick(playedMeasureCounter, routine.gapClick);
      const globalMeasure = section.startMeasure + m;

      for (let b = 0; b < beatsPerMeasure; b++) {
        const progress =
          totalBeatsInSection > 1 ? beatInSection / (totalBeatsInSection - 1) : 0;
        const interpolatedBpm =
          section.ramp.type === 'linear'
            ? clampBpm(startBpm + (endBpm - startBpm) * progress)
            : startBpm;

        const durationSeconds = 60 / interpolatedBpm;
        const accent = pattern[b];

        events.push({
          eventIndex: eventIndex++,
          sectionId: section.id,
          sectionIndex: section.sectionIndex,
          sectionName: section.name,
          measureNumber: globalMeasure,
          measureInSection: m + 1,
          beatInMeasure: b + 1,
          beatsPerMeasure,
          accent,
          effectiveAccent: isMuted ? 0 : accent,
          bpm: interpolatedBpm,
          durationSeconds,
          startTimeSeconds: currentTime,
          isCountIn: false,
          isMuted,
        });

        currentTime += durationSeconds;
        beatInSection++;
      }

      playedMeasureCounter++;
    }
  }

  return events;
}

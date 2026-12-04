export type BeatDenominator = 2 | 4 | 8 | 16;

export interface TimeSignature {
  numerator: number;
  denominator: BeatDenominator;
}

/**
 * Defines which note value corresponds to 1 BPM pulse.
 * Crucial for compound meters (e.g. 6/8 in eighth-note subdivision vs. dotted-quarter).
 */
export type BeatUnit = 'quarter' | 'dotted-quarter' | 'eighth' | 'half';

/**
 * 0 = muted/silent, 1 = normal beat, 2 = secondary accent (group start), 3 = primary accent (downbeat)
 */
export type AccentLevel = 0 | 1 | 2 | 3;

export type AgogicTerm =
  | 'Largo'
  | 'Adagio'
  | 'Andante'
  | 'Moderato'
  | 'Allegretto'
  | 'Allegro'
  | 'Vivace'
  | 'Presto';

export type TempoRamp =
  | { type: 'constant' }
  | { type: 'linear'; targetBpm: number };

export interface SectionBlock {
  id: string;
  name: string;
  measureCount: number;
  timeSignature: TimeSignature;
  beatUnit: BeatUnit;
  accentPattern: AccentLevel[];
  agogicTerm?: AgogicTerm;
  bpm: number;
  ramp: TempoRamp;
}

export interface ResolvedSectionBlock extends SectionBlock {
  sectionIndex: number;
  startMeasure: number;
  endMeasure: number;
}

export interface SpeedTrainerConfig {
  enabled: boolean;
  startSectionId: string;
  endSectionId: string;
  bpmIncrement: number;
  loopsPerStep: number;
  maxBpmOffset: number;
}

export interface GapClickConfig {
  enabled: boolean;
  playMeasures: number;
  muteMeasures: number;
}

export interface PieceRoutine {
  id: string;
  version: 1;
  title: string;
  composer?: string;
  countInMeasures: number;
  sections: SectionBlock[];
  speedTrainer: SpeedTrainerConfig;
  gapClick: GapClickConfig;
  updatedAt: number;
}

export interface TimelineBeatEvent {
  eventIndex: number;
  sectionId: string;
  sectionIndex: number;
  sectionName: string;
  /** 1-based global measure number (0 or negative during count-in) */
  measureNumber: number;
  /** 1-based measure index within the current section */
  measureInSection: number;
  /** 1-based beat index within the measure */
  beatInMeasure: number;
  beatsPerMeasure: number;
  accent: AccentLevel;
  /** Effective accent after Gap Click muting */
  effectiveAccent: AccentLevel;
  bpm: number;
  durationSeconds: number;
  startTimeSeconds: number;
  isCountIn: boolean;
  isMuted: boolean;
}

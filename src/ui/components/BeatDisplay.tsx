import { AlertTriangle, VolumeX } from 'lucide-react';
import type { AudioEngineStatus, VisualBeatFrame } from '../../audio/audioEngine';
import type { ResolvedSectionBlock } from '../../core/types';

interface BeatDisplayProps {
  status: AudioEngineStatus;
  frame: VisualBeatFrame | null;
  fallbackSection: ResolvedSectionBlock | undefined;
  isDark: boolean;
  onResume: () => void;
}

export function BeatDisplay({
  status,
  frame,
  fallbackSection,
  isDark,
  onResume,
}: BeatDisplayProps) {
  const ev = frame?.event;
  const activeMeasure = ev ? ev.measureNumber : fallbackSection?.startMeasure ?? 1;
  const activeBpm = ev ? ev.bpm : fallbackSection?.bpm ?? 100;
  const activeSectionName = ev ? ev.sectionName : fallbackSection?.name ?? 'Sin secciones';
  const activeBeat = ev ? ev.beatInMeasure : 0;
  const isCountIn = ev?.isCountIn ?? false;
  const isMuted = ev?.isMuted ?? false;

  const pattern =
    fallbackSection && (!ev || ev.sectionId === fallbackSection.id)
      ? fallbackSection.accentPattern
      : Array.from({ length: ev?.beatsPerMeasure ?? 4 }, (_, idx) =>
          idx === 0 ? 3 : 1,
        );

  const cardBg = isDark
    ? 'bg-zinc-900/90 border-zinc-800 text-zinc-50'
    : 'bg-white border-zinc-300 text-zinc-950 shadow-sm';
  const mutedText = isDark ? 'text-zinc-400' : 'text-zinc-600';

  return (
    <section
      aria-label="Monitor de pulso"
      className={`rounded-2xl border p-4 sm:p-5 transition-colors ${cardBg}`}
    >
      {status === 'interrupted' && (
        <button
          type="button"
          onClick={onResume}
          className="mb-3 w-full flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-zinc-950 active:scale-[0.99]"
        >
          <AlertTriangle className="h-4 w-4" />
          Audio interrumpido por iPadOS — Toca para reanudar
        </button>
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-xs font-semibold uppercase tracking-wider text-amber-500">
              {isCountIn ? 'Cuenta previa' : activeSectionName}
            </span>
            {isMuted && (
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                <VolumeX className="h-3 w-3" /> Gap
              </span>
            )}
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className={`text-xs font-medium uppercase ${mutedText}`}>Compás</span>
            <span
              className="text-5xl sm:text-6xl font-black tracking-tight tabular-nums leading-none"
              data-testid="measure-display"
            >
              {isCountIn ? `${activeMeasure}` : activeMeasure}
            </span>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className={`text-xs font-medium uppercase ${mutedText}`}>
            {fallbackSection
              ? `${fallbackSection.timeSignature.numerator}/${fallbackSection.timeSignature.denominator}`
              : '4/4'}
          </div>
          <div className="mt-1 flex items-baseline justify-end gap-1">
            <span className="text-3xl sm:text-4xl font-extrabold tabular-nums leading-none">
              {activeBpm}
            </span>
            <span className={`text-xs font-semibold ${mutedText}`}>BPM</span>
          </div>
          {frame && frame.speedTrainerOffset > 0 && (
            <div className="mt-0.5 text-[11px] font-semibold text-emerald-400">
              +{frame.speedTrainerOffset} BPM (Ciclo {frame.loopNumber})
            </div>
          )}
        </div>
      </div>

      {/* Visual Beat Pads */}
      <div className="mt-4 flex flex-wrap items-center gap-2" aria-label="Pulsos del compás">
        {pattern.map((accent, idx) => {
          const beatNumber = idx + 1;
          const isCurrent = status === 'playing' && activeBeat === beatNumber;

          let padStyle = isDark
            ? 'bg-zinc-800 border-zinc-700 text-zinc-400'
            : 'bg-zinc-100 border-zinc-300 text-zinc-600';

          if (accent === 0 || isMuted) {
            padStyle = isDark
              ? 'bg-zinc-950/60 border-zinc-800 text-zinc-600'
              : 'bg-zinc-50 border-zinc-200 text-zinc-400';
          }

          if (isCurrent) {
            if (accent === 3) {
              padStyle = 'bg-amber-400 border-amber-300 text-zinc-950 scale-105 shadow-lg shadow-amber-500/25';
            } else if (accent === 2) {
              padStyle = 'bg-sky-400 border-sky-300 text-zinc-950 scale-105 shadow-md shadow-sky-500/20';
            } else if (accent === 1) {
              padStyle = isDark
                ? 'bg-zinc-100 border-white text-zinc-950 scale-105'
                : 'bg-zinc-900 border-zinc-950 text-white scale-105';
            } else {
              padStyle = 'bg-zinc-700 border-zinc-500 text-zinc-200 scale-105';
            }
          }

          const heightClass = accent === 3 ? 'h-12' : accent === 2 ? 'h-10' : 'h-9';

          return (
            <div
              key={beatNumber}
              className={`flex-1 min-w-[2.25rem] ${heightClass} rounded-xl border-2 flex items-center justify-center font-bold text-sm tabular-nums transition-transform duration-75 ${padStyle}`}
            >
              {beatNumber}
            </div>
          );
        })}
      </div>
    </section>
  );
}

import { useEffect, useRef } from 'react';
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

/** Evaluates a quadratic Bezier point along M 24,84 Q 160,12 296,84 */
function getArcPoint(t: number): { x: number; y: number } {
  const mt = 1 - t;
  const x = mt * mt * 24 + 2 * mt * t * 160 + t * t * 296;
  const y = mt * mt * 84 + 2 * mt * t * 12 + t * t * 84;
  return { x, y };
}

export function BeatDisplay({
  status,
  frame,
  fallbackSection,
  isDark,
  onResume,
}: BeatDisplayProps) {
  const dotRef = useRef<SVGCircleElement | null>(null);
  const haloRef = useRef<SVGCircleElement | null>(null);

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

  // Smooth 60fps conducting arc animation driven by beat duration
  useEffect(() => {
    if (status !== 'playing' || !ev) {
      const rest = getArcPoint(0.5);
      dotRef.current?.setAttribute('cx', String(rest.x));
      dotRef.current?.setAttribute('cy', String(rest.y));
      haloRef.current?.setAttribute('cx', String(rest.x));
      haloRef.current?.setAttribute('cy', String(rest.y));
      return;
    }

    const startMs = performance.now();
    const durationMs = Math.max(80, ev.durationSeconds * 1000);
    // Alternate sweep direction each beat like a conductor's pendulum
    const forward = ev.beatInMeasure % 2 === 1;
    let rafId = 0;

    const animate = () => {
      const elapsed = performance.now() - startMs;
      const linear = Math.min(1, Math.max(0, elapsed / durationMs));
      const eased = 0.5 - 0.5 * Math.cos(Math.PI * linear);
      const t = forward ? eased : 1 - eased;
      const pt = getArcPoint(t);

      dotRef.current?.setAttribute('cx', pt.x.toFixed(2));
      dotRef.current?.setAttribute('cy', pt.y.toFixed(2));
      haloRef.current?.setAttribute('cx', pt.x.toFixed(2));
      haloRef.current?.setAttribute('cy', pt.y.toFixed(2));

      if (linear < 1) {
        rafId = requestAnimationFrame(animate);
      }
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [status, ev]);

  const cardBg = isDark
    ? 'lg:bg-zinc-900/90 lg:border-zinc-800 text-zinc-50'
    : 'lg:bg-white lg:border-zinc-300 text-zinc-950 lg:shadow-sm';
  const mutedText = isDark ? 'text-zinc-400' : 'text-zinc-600';

  const activeAccent = ev?.effectiveAccent ?? 3;
  const dotColor =
    status !== 'playing'
      ? '#71717a'
      : isMuted
        ? '#52525b'
        : activeAccent === 3
          ? '#f59e0b'
          : activeAccent === 2
            ? '#38bdf8'
            : isDark
              ? '#fafafa'
              : '#18181b';

  return (
    <section
      aria-label="Monitor de pulso"
      className={`rounded-2xl lg:border p-2 sm:p-5 transition-colors space-y-5 ${cardBg}`}
    >
      {status === 'interrupted' && (
        <button
          type="button"
          onClick={onResume}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-zinc-950 active:scale-[0.99]"
        >
          <AlertTriangle className="h-4 w-4" />
          Audio interrumpido por iOS — Toca para reanudar
        </button>
      )}

      {/* Conducting Arc */}
      <div className="relative mx-auto max-w-xs">
        <svg
          viewBox="0 0 320 96"
          className="w-full h-24 overflow-visible"
          aria-hidden="true"
        >
          <path
            d="M 24 84 Q 160 12 296 84"
            fill="none"
            stroke={isDark ? '#27272a' : '#d4d4d8'}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="24" cy="84" r="3.5" fill={isDark ? '#3f3f46' : '#a1a1aa'} />
          <circle cx="296" cy="84" r="3.5" fill={isDark ? '#3f3f46' : '#a1a1aa'} />
          <circle
            ref={haloRef}
            cx="160"
            cy="48"
            r={status === 'playing' ? 14 : 0}
            fill={dotColor}
            opacity="0.2"
          />
          <circle
            ref={dotRef}
            cx="160"
            cy="48"
            r="8.5"
            fill={dotColor}
          />
        </svg>
      </div>

      {/* Measure + BPM Readout */}
      <div className="flex items-end justify-between gap-4 px-1">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-xs font-bold uppercase tracking-wider text-amber-500">
              {isCountIn ? 'Cuenta previa' : activeSectionName}
            </span>
            {isMuted && (
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                <VolumeX className="h-3 w-3" /> Gap
              </span>
            )}
          </div>
          <div className="mt-1 flex items-baseline gap-2.5">
            <span className={`text-xs font-medium uppercase ${mutedText}`}>Compás</span>
            <span
              className="text-6xl sm:text-7xl font-black tracking-tight tabular-nums leading-none"
              data-testid="measure-display"
            >
              {activeMeasure}
            </span>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className={`text-xs font-semibold uppercase ${mutedText}`}>
            {fallbackSection
              ? `${fallbackSection.timeSignature.numerator}/${fallbackSection.timeSignature.denominator}`
              : '4/4'}
            {fallbackSection?.agogicTerm ? ` · ${fallbackSection.agogicTerm}` : ''}
          </div>
          <div className="mt-1 flex items-baseline justify-end gap-1">
            <span className="text-4xl sm:text-5xl font-extrabold tabular-nums leading-none">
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
      <div className="flex flex-wrap items-center gap-2" aria-label="Pulsos del compás">
        {pattern.map((accent, idx) => {
          const beatNumber = idx + 1;
          const isCurrent = status === 'playing' && activeBeat === beatNumber;

          let padStyle = isDark
            ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
            : 'bg-zinc-100 border-zinc-300 text-zinc-600';

          if (accent === 0 || isMuted) {
            padStyle = isDark
              ? 'bg-zinc-950/60 border-zinc-800/70 text-zinc-600'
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

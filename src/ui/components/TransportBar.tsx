import { Play, RotateCcw, SkipBack, SkipForward, Square, Volume2 } from 'lucide-react';
import type { AudioEngineStatus } from '../../audio/audioEngine';
import type { SoundTimbre } from '../../audio/soundBank';

interface TransportBarProps {
  status: AudioEngineStatus;
  canNavigatePrev: boolean;
  canNavigateNext: boolean;
  countInMeasures: number;
  timbre: SoundTimbre;
  volume: number;
  isDark: boolean;
  onTogglePlay: () => void;
  onPrevSection: () => void;
  onNextSection: () => void;
  onRestartSection: () => void;
  onCountInChange: (measures: number) => void;
  onTimbreChange: (timbre: SoundTimbre) => void;
  onVolumeChange: (volume: number) => void;
}

export function TransportBar({
  status,
  canNavigatePrev,
  canNavigateNext,
  countInMeasures,
  timbre,
  volume,
  isDark,
  onTogglePlay,
  onPrevSection,
  onNextSection,
  onRestartSection,
  onCountInChange,
  onTimbreChange,
  onVolumeChange,
}: TransportBarProps) {
  const isPlaying = status === 'playing';
  const cardBg = isDark
    ? 'lg:bg-zinc-900/90 lg:border-zinc-800 text-zinc-100'
    : 'lg:bg-white lg:border-zinc-300 text-zinc-900 lg:shadow-sm';
  const btnSecondary = isDark
    ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100 disabled:opacity-35'
    : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-900 disabled:opacity-35';
  const inputBg = isDark
    ? 'bg-zinc-800 border-zinc-700 text-zinc-100'
    : 'bg-zinc-100 border-zinc-300 text-zinc-900';

  return (
    <section
      aria-label="Controles de transporte"
      className={`rounded-2xl lg:border p-1 lg:p-4 space-y-3 ${cardBg}`}
    >
      {/* Primary large touch buttons for Split View */}
      <div className="grid grid-cols-5 gap-2">
        <button
          type="button"
          onClick={onPrevSection}
          disabled={!canNavigatePrev}
          aria-label="Sección anterior"
          title="Sección anterior"
          className={`min-h-13 rounded-xl flex items-center justify-center transition active:scale-95 ${btnSecondary}`}
        >
          <SkipBack className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onRestartSection}
          aria-label="Reiniciar sección"
          title="Reiniciar sección"
          className={`min-h-13 rounded-xl flex items-center justify-center transition active:scale-95 ${btnSecondary}`}
        >
          <RotateCcw className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Detener' : 'Reproducir'}
          className={`col-span-2 min-h-13 rounded-xl flex items-center justify-center gap-2 font-bold text-base transition active:scale-95 ${
            isPlaying
              ? 'bg-rose-500 hover:bg-rose-400 text-white'
              : 'bg-amber-400 hover:bg-amber-300 text-zinc-950'
          }`}
        >
          {isPlaying ? (
            <>
              <Square className="h-5 w-5 fill-current" />
              <span>Stop</span>
            </>
          ) : (
            <>
              <Play className="h-5 w-5 fill-current" />
              <span>Play</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onNextSection}
          disabled={!canNavigateNext}
          aria-label="Siguiente sección"
          title="Siguiente sección"
          className={`min-h-13 rounded-xl flex items-center justify-center transition active:scale-95 ${btnSecondary}`}
        >
          <SkipForward className="h-5 w-5" />
        </button>
      </div>

      {/* Compact audio & count-in bar (desktop/tablet; on mobile lives in Studio tab) */}
      <div className="hidden lg:flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <span className={isDark ? 'text-zinc-400' : 'text-zinc-600'}>Cuenta:</span>
          {[0, 1, 2].map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => onCountInChange(count)}
              className={`h-8 min-w-8 px-2 rounded-lg font-semibold transition ${
                countInMeasures === count
                  ? 'bg-amber-400 text-zinc-950'
                  : btnSecondary
              }`}
            >
              {count}
            </button>
          ))}
        </div>

        <select
          aria-label="Timbre del metrónomo"
          value={timbre}
          onChange={(e) => onTimbreChange(e.target.value as SoundTimbre)}
          className={`h-8 rounded-lg border px-2 text-xs font-medium ${inputBg}`}
        >
          <option value="mechanical">Mecánico</option>
          <option value="woodblock">Madera</option>
          <option value="soft">Fieltro</option>
          <option value="digital">Digital</option>
        </select>

        <label className="flex items-center gap-1.5 min-w-[100px] flex-1 max-w-[150px]">
          <Volume2 className="h-4 w-4 shrink-0 text-amber-500" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            aria-label="Volumen"
            className="w-full accent-amber-400"
          />
        </label>
      </div>
    </section>
  );
}

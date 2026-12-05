import { useState } from 'react';
import { ChevronDown, ChevronUp, Gauge, VolumeX } from 'lucide-react';
import type {
  GapClickConfig,
  ResolvedSectionBlock,
  SpeedTrainerConfig,
} from '../../core/types';

interface PracticeToolsProps {
  sections: ResolvedSectionBlock[];
  speedTrainer: SpeedTrainerConfig;
  gapClick: GapClickConfig;
  isDark: boolean;
  onChangeSpeedTrainer: (next: SpeedTrainerConfig) => void;
  onChangeGapClick: (next: GapClickConfig) => void;
}

export function PracticeTools({
  sections,
  speedTrainer,
  gapClick,
  isDark,
  onChangeSpeedTrainer,
  onChangeGapClick,
}: PracticeToolsProps) {
  const [expanded, setExpanded] = useState(
    speedTrainer.enabled || gapClick.enabled,
  );

  const cardBg = isDark
    ? 'bg-zinc-900/90 border-zinc-800 text-zinc-100'
    : 'bg-white border-zinc-300 text-zinc-900 shadow-sm';
  const subCardBg = isDark
    ? 'bg-zinc-950/60 border-zinc-800'
    : 'bg-zinc-50 border-zinc-200';
  const inputBg = isDark
    ? 'bg-zinc-900 border-zinc-700 text-zinc-100'
    : 'bg-white border-zinc-300 text-zinc-900';
  const mutedText = isDark ? 'text-zinc-400' : 'text-zinc-600';

  const activeCount = (speedTrainer.enabled ? 1 : 0) + (gapClick.enabled ? 1 : 0);

  return (
    <section
      aria-label="Herramientas de estudio"
      className={`rounded-2xl border p-3 sm:p-4 ${cardBg}`}
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 text-left"
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold uppercase tracking-wider text-amber-500">
            Herramientas de Estudio
          </span>
          {activeCount > 0 && (
            <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-400">
              {activeCount} activa{activeCount > 1 ? 's' : ''}
            </span>
          )}
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 text-zinc-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-zinc-400" />
        )}
      </button>

      {expanded && (
        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Speed Trainer */}
          <div className={`rounded-xl border p-3 space-y-2.5 ${subCardBg}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-sm">
                <Gauge className="h-4 w-4 text-emerald-400" />
                <span>Speed Trainer</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={speedTrainer.enabled}
                onClick={() =>
                  onChangeSpeedTrainer({
                    ...speedTrainer,
                    enabled: !speedTrainer.enabled,
                  })
                }
                className={`h-7 px-3 rounded-full text-xs font-bold transition ${
                  speedTrainer.enabled
                    ? 'bg-emerald-400 text-zinc-950'
                    : isDark
                      ? 'bg-zinc-800 text-zinc-400'
                      : 'bg-zinc-200 text-zinc-700'
                }`}
              >
                {speedTrainer.enabled ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="space-y-1">
                <span className={mutedText}>Desde</span>
                <select
                  value={speedTrainer.startSectionId}
                  onChange={(e) =>
                    onChangeSpeedTrainer({
                      ...speedTrainer,
                      startSectionId: e.target.value,
                    })
                  }
                  className={`w-full h-9 rounded-lg border px-2 text-xs ${inputBg}`}
                >
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      c.{s.startMeasure} {s.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className={mutedText}>Hasta</span>
                <select
                  value={speedTrainer.endSectionId}
                  onChange={(e) =>
                    onChangeSpeedTrainer({
                      ...speedTrainer,
                      endSectionId: e.target.value,
                    })
                  }
                  className={`w-full h-9 rounded-lg border px-2 text-xs ${inputBg}`}
                >
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      c.{s.endMeasure} {s.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <label className="space-y-1">
                <span className={mutedText}>+BPM</span>
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={speedTrainer.bpmIncrement}
                  onChange={(e) =>
                    onChangeSpeedTrainer({
                      ...speedTrainer,
                      bpmIncrement: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className={`w-full h-9 rounded-lg border px-2 text-center tabular-nums ${inputBg}`}
                />
              </label>
              <label className="space-y-1">
                <span className={mutedText}>Cada ciclos</span>
                <input
                  type="number"
                  min={1}
                  max={16}
                  value={speedTrainer.loopsPerStep}
                  onChange={(e) =>
                    onChangeSpeedTrainer({
                      ...speedTrainer,
                      loopsPerStep: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className={`w-full h-9 rounded-lg border px-2 text-center tabular-nums ${inputBg}`}
                />
              </label>
              <label className="space-y-1">
                <span className={mutedText}>Tope (+BPM)</span>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={speedTrainer.maxBpmOffset}
                  onChange={(e) =>
                    onChangeSpeedTrainer({
                      ...speedTrainer,
                      maxBpmOffset: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`w-full h-9 rounded-lg border px-2 text-center tabular-nums ${inputBg}`}
                />
              </label>
            </div>
          </div>

          {/* Gap Click */}
          <div className={`rounded-xl border p-3 space-y-2.5 ${subCardBg}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-sm">
                <VolumeX className="h-4 w-4 text-sky-400" />
                <span>Gap Click</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={gapClick.enabled}
                onClick={() =>
                  onChangeGapClick({
                    ...gapClick,
                    enabled: !gapClick.enabled,
                  })
                }
                className={`h-7 px-3 rounded-full text-xs font-bold transition ${
                  gapClick.enabled
                    ? 'bg-sky-400 text-zinc-950'
                    : isDark
                      ? 'bg-zinc-800 text-zinc-400'
                      : 'bg-zinc-200 text-zinc-700'
                }`}
              >
                {gapClick.enabled ? 'ON' : 'OFF'}
              </button>
            </div>

            <p className={`text-xs ${mutedText}`}>
              Silencia compases periódicamente manteniendo el conteo visual para entrenar el pulso interno.
            </p>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="space-y-1">
                <span className={mutedText}>Compases sonando</span>
                <input
                  type="number"
                  min={1}
                  max={32}
                  value={gapClick.playMeasures}
                  onChange={(e) =>
                    onChangeGapClick({
                      ...gapClick,
                      playMeasures: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className={`w-full h-9 rounded-lg border px-2 text-center tabular-nums ${inputBg}`}
                />
              </label>
              <label className="space-y-1">
                <span className={mutedText}>Compases en silencio</span>
                <input
                  type="number"
                  min={1}
                  max={16}
                  value={gapClick.muteMeasures}
                  onChange={(e) =>
                    onChangeGapClick({
                      ...gapClick,
                      muteMeasures: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className={`w-full h-9 rounded-lg border px-2 text-center tabular-nums ${inputBg}`}
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

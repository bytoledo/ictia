import { useRef, useState } from 'react';
import { ArrowRightToLine, Hand } from 'lucide-react';
import {
  getBeatsPerMeasure,
  getDefaultAccentPattern,
  isCompoundMeter,
  normalizeAccentPattern,
} from '../../core/accents';
import {
  AGOGIC_RANGES,
  clampBpm,
  getAgogicForBpm,
  getDefaultBpmForAgogic,
} from '../../core/agogic';
import type {
  AccentLevel,
  AgogicTerm,
  BeatDenominator,
  BeatUnit,
  SectionBlock,
  TimeSignature,
} from '../../core/types';

interface FixedMetronomePanelProps {
  section: SectionBlock;
  isDark: boolean;
  onChange: (next: SectionBlock) => void;
  onSendToPiece: (section: SectionBlock) => void;
}

const QUICK_METERS: readonly TimeSignature[] = [
  { numerator: 1, denominator: 4 },
  { numerator: 2, denominator: 4 },
  { numerator: 3, denominator: 4 },
  { numerator: 4, denominator: 4 },
  { numerator: 5, denominator: 4 },
  { numerator: 6, denominator: 8 },
  { numerator: 7, denominator: 8 },
];

const DENOMINATORS: readonly BeatDenominator[] = [2, 4, 8, 16];

export function FixedMetronomePanel({
  section,
  isDark,
  onChange,
  onSendToPiece,
}: FixedMetronomePanelProps) {
  const tapTimesRef = useRef<number[]>([]);
  const isPresetMeter = QUICK_METERS.some(
    (ts) =>
      ts.numerator === section.timeSignature.numerator &&
      ts.denominator === section.timeSignature.denominator,
  );
  const [showCustomMeter, setShowCustomMeter] = useState(!isPresetMeter);

  const compound = isCompoundMeter(section.timeSignature);
  const beatsCount = getBeatsPerMeasure(section.timeSignature, section.beatUnit);

  const updateBpm = (nextBpm: number) => {
    const clamped = clampBpm(nextBpm);
    onChange({
      ...section,
      bpm: clamped,
      agogicTerm: getAgogicForBpm(clamped),
    });
  };

  const selectAgogic = (term: AgogicTerm) => {
    onChange({
      ...section,
      agogicTerm: term,
      bpm: getDefaultBpmForAgogic(term),
    });
  };

  const selectMeter = (ts: TimeSignature) => {
    const safeNum = Math.min(32, Math.max(1, Math.floor(ts.numerator)));
    const safeTs: TimeSignature = { numerator: safeNum, denominator: ts.denominator };
    const nextUnit: BeatUnit =
      safeTs.denominator === 8
        ? 'eighth'
        : safeTs.denominator === 2
          ? 'half'
          : 'quarter';
    onChange({
      ...section,
      timeSignature: safeTs,
      beatUnit: nextUnit,
      accentPattern:
        safeTs.numerator === 1 ? [1] : getDefaultAccentPattern(safeTs, nextUnit),
    });
  };

  const selectBeatUnit = (beatUnit: BeatUnit) => {
    onChange({
      ...section,
      beatUnit,
      accentPattern: getDefaultAccentPattern(section.timeSignature, beatUnit),
    });
  };

  const cycleAccent = (idx: number) => {
    const order: AccentLevel[] = [3, 2, 1, 0];
    const current = section.accentPattern[idx] ?? 1;
    const next = order[(order.indexOf(current) + 1) % order.length];
    const updated = normalizeAccentPattern(section.accentPattern, beatsCount);
    updated[idx] = next;
    onChange({ ...section, accentPattern: updated });
  };

  const handleTapTempo = () => {
    const now = performance.now();
    const recent = tapTimesRef.current.filter((t) => now - t < 2000);
    recent.push(now);
    tapTimesRef.current = recent.slice(-5);

    if (recent.length >= 2) {
      let sum = 0;
      for (let i = 1; i < recent.length; i++) {
        sum += recent[i] - recent[i - 1];
      }
      const avgMs = sum / (recent.length - 1);
      if (avgMs > 0) {
        updateBpm(60000 / avgMs);
      }
    }
  };

  const cardBg = isDark
    ? 'bg-zinc-900/90 border-zinc-800 text-zinc-100'
    : 'bg-white border-zinc-300 text-zinc-900 shadow-sm';
  const inputBg = isDark
    ? 'bg-zinc-950 border-zinc-700 text-zinc-100'
    : 'bg-zinc-50 border-zinc-300 text-zinc-900';
  const chipBg = isDark
    ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
    : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-800';
  const mutedText = isDark ? 'text-zinc-400' : 'text-zinc-600';

  return (
    <section
      aria-label="Metrónomo de pulso fijo"
      className={`rounded-2xl border p-4 space-y-4 ${cardBg}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-amber-500">
            Pulso Fijo
          </h2>
          <p className={`text-xs ${mutedText}`}>
            Ajusta tempo, métrica o acentos en vivo sin detener el metrónomo.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSendToPiece(section)}
          title="Agregar este tempo como nueva sección en tu obra"
          className={`h-9 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 ${chipBg}`}
        >
          <ArrowRightToLine className="h-3.5 w-3.5 text-amber-400" />
          <span className="hidden sm:inline">Enviar a obra</span>
        </button>
      </div>

      {/* Live BPM & Tap Tempo */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium">Tempo</span>
          <span className="font-bold text-amber-400">
            {section.agogicTerm ?? 'Personalizado'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {[-5, -1].map((delta) => (
            <button
              key={delta}
              type="button"
              onClick={() => updateBpm(section.bpm + delta)}
              className={`h-12 px-3 rounded-xl text-xs font-bold tabular-nums active:scale-95 ${chipBg}`}
            >
              {delta}
            </button>
          ))}
          <input
            type="number"
            min={20}
            max={300}
            aria-label="BPM fijo"
            value={section.bpm}
            onChange={(e) => updateBpm(Number(e.target.value) || 20)}
            className={`flex-1 min-w-[4rem] h-12 rounded-xl border px-2 text-center text-xl font-black tabular-nums ${inputBg}`}
          />
          {[1, 5].map((delta) => (
            <button
              key={delta}
              type="button"
              onClick={() => updateBpm(section.bpm + delta)}
              className={`h-12 px-3 rounded-xl text-xs font-bold tabular-nums active:scale-95 ${chipBg}`}
            >
              +{delta}
            </button>
          ))}
          <button
            type="button"
            onClick={handleTapTempo}
            className="h-12 px-3.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-zinc-950 text-xs font-extrabold inline-flex items-center gap-1.5 active:scale-95 shrink-0"
          >
            <Hand className="h-4 w-4" />
            <span>Tap</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {AGOGIC_RANGES.map((r) => (
            <button
              key={r.term}
              type="button"
              onClick={() => selectAgogic(r.term)}
              className={`h-8 px-2.5 rounded-lg text-xs font-semibold transition ${
                section.agogicTerm === r.term
                  ? 'bg-amber-400 text-zinc-950'
                  : chipBg
              }`}
            >
              {r.term}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Meter Selector */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium">Compás</span>
          {compound && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => selectBeatUnit('eighth')}
                className={`h-7 px-2 rounded-lg text-[11px] font-semibold ${
                  section.beatUnit === 'eighth'
                    ? 'bg-amber-400 text-zinc-950'
                    : chipBg
                }`}
              >
                Corcheas ({section.timeSignature.numerator})
              </button>
              <button
                type="button"
                onClick={() => selectBeatUnit('dotted-quarter')}
                className={`h-7 px-2 rounded-lg text-[11px] font-semibold ${
                  section.beatUnit === 'dotted-quarter'
                    ? 'bg-amber-400 text-zinc-950'
                    : chipBg
                }`}
              >
                Pulso comp. ({section.timeSignature.numerator / 3})
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_METERS.map((ts) => {
            const active =
              section.timeSignature.numerator === ts.numerator &&
              section.timeSignature.denominator === ts.denominator;
            const label =
              ts.numerator === 1 ? 'Libre (1/4)' : `${ts.numerator}/${ts.denominator}`;

            return (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setShowCustomMeter(false);
                  selectMeter(ts);
                }}
                className={`h-9 px-3 rounded-xl text-xs font-bold tabular-nums transition ${
                  active ? 'bg-amber-400 text-zinc-950' : chipBg
                }`}
              >
                {label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShowCustomMeter((prev) => !prev)}
            className={`h-9 px-3 rounded-xl text-xs font-bold transition ${
              !isPresetMeter || showCustomMeter
                ? 'bg-amber-400 text-zinc-950'
                : chipBg
            }`}
          >
            Otro
          </button>
        </div>

        {(showCustomMeter || !isPresetMeter) && (
          <div className="flex items-center gap-2 pt-1">
            <span className={`text-xs ${mutedText}`}>Compás manual:</span>
            <input
              type="number"
              min={1}
              max={32}
              aria-label="Numerador manual"
              value={section.timeSignature.numerator}
              onChange={(e) =>
                selectMeter({
                  numerator: Number(e.target.value) || 1,
                  denominator: section.timeSignature.denominator,
                })
              }
              className={`w-16 h-9 rounded-xl border px-2 text-center text-sm font-bold tabular-nums ${inputBg}`}
            />
            <span className="font-bold">/</span>
            <select
              aria-label="Denominador manual"
              value={section.timeSignature.denominator}
              onChange={(e) =>
                selectMeter({
                  numerator: section.timeSignature.numerator,
                  denominator: Number(e.target.value) as BeatDenominator,
                })
              }
              className={`h-9 rounded-xl border px-2.5 text-sm font-bold tabular-nums ${inputBg}`}
            >
              {DENOMINATORS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Interactive Beat Accents */}
      <div className="space-y-2">
        <span className="block text-xs font-medium">
          Acentos (toca cada pulso para ajustar)
        </span>
        <div className="flex flex-wrap gap-2">
          {normalizeAccentPattern(section.accentPattern, beatsCount).map(
            (lvl, idx) => {
              const color =
                lvl === 3
                  ? 'bg-amber-400 text-zinc-950 border-amber-300'
                  : lvl === 2
                    ? 'bg-sky-400 text-zinc-950 border-sky-300'
                    : lvl === 1
                      ? `${chipBg} border-zinc-600`
                      : 'bg-zinc-950/50 text-zinc-500 border-zinc-800';
              const label =
                lvl === 3
                  ? 'Fuerte'
                  : lvl === 2
                    ? 'Medio'
                    : lvl === 1
                      ? 'Normal'
                      : 'Mudo';

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => cycleAccent(idx)}
                  className={`min-w-[3rem] flex-1 h-11 rounded-xl border px-2 flex flex-col items-center justify-center text-xs font-bold ${color}`}
                >
                  <span>{idx + 1}</span>
                  <span className="text-[10px] font-medium opacity-80">
                    {label}
                  </span>
                </button>
              );
            },
          )}
        </div>
      </div>
    </section>
  );
}

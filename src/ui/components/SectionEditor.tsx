import { useState } from 'react';
import { X } from 'lucide-react';
import {
  getAccentPresets,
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
} from '../../core/types';

interface SectionEditorProps {
  section: SectionBlock;
  isDark: boolean;
  onSave: (updated: SectionBlock) => void;
  onClose: () => void;
}

const DENOMINATORS: BeatDenominator[] = [2, 4, 8, 16];

export function SectionEditor({
  section,
  isDark,
  onSave,
  onClose,
}: SectionEditorProps) {
  const [draft, setDraft] = useState<SectionBlock>({ ...section });

  const compound = isCompoundMeter(draft.timeSignature);
  const beatsCount = getBeatsPerMeasure(draft.timeSignature, draft.beatUnit);
  const presets = getAccentPresets(draft.timeSignature, draft.beatUnit);

  const updateTimeSignature = (numerator: number, denominator: BeatDenominator) => {
    const safeNum = Math.min(16, Math.max(1, numerator));
    const ts = { numerator: safeNum, denominator };
    const nextUnit: BeatUnit =
      denominator === 8 ? 'eighth' : denominator === 2 ? 'half' : 'quarter';
    setDraft((prev) => ({
      ...prev,
      timeSignature: ts,
      beatUnit: nextUnit,
      accentPattern: getDefaultAccentPattern(ts, nextUnit),
    }));
  };

  const updateBeatUnit = (beatUnit: BeatUnit) => {
    setDraft((prev) => ({
      ...prev,
      beatUnit,
      accentPattern: getDefaultAccentPattern(prev.timeSignature, beatUnit),
    }));
  };

  const updateBpm = (nextBpm: number) => {
    const clamped = clampBpm(nextBpm);
    setDraft((prev) => ({
      ...prev,
      bpm: clamped,
      agogicTerm: getAgogicForBpm(clamped),
    }));
  };

  const selectAgogic = (term: AgogicTerm) => {
    const bpm = getDefaultBpmForAgogic(term);
    setDraft((prev) => ({
      ...prev,
      agogicTerm: term,
      bpm,
    }));
  };

  const cycleAccent = (beatIdx: number) => {
    const order: AccentLevel[] = [3, 2, 1, 0];
    const current = draft.accentPattern[beatIdx] ?? 1;
    const next = order[(order.indexOf(current) + 1) % order.length];
    const updated = normalizeAccentPattern(draft.accentPattern, beatsCount);
    updated[beatIdx] = next;
    setDraft((prev) => ({ ...prev, accentPattern: updated }));
  };

  const panelBg = isDark
    ? 'bg-zinc-900 border-zinc-700 text-zinc-100'
    : 'bg-white border-zinc-300 text-zinc-900';
  const inputBg = isDark
    ? 'bg-zinc-950 border-zinc-700 text-zinc-100'
    : 'bg-zinc-50 border-zinc-300 text-zinc-900';
  const chipBg = isDark
    ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
    : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-800';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Editar ${draft.name}`}
    >
      <div
        className={`w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border p-4 sm:p-5 space-y-4 ${panelBg}`}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">Editar Sección</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className={`h-9 w-9 rounded-lg flex items-center justify-center ${chipBg}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Name & Measure Count */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="sm:col-span-2 block space-y-1 text-xs font-medium">
            <span>Nombre de la sección</span>
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className={`w-full h-10 rounded-xl border px-3 text-sm ${inputBg}`}
            />
          </label>
          <label className="block space-y-1 text-xs font-medium">
            <span>Compases</span>
            <input
              type="number"
              min={1}
              max={999}
              value={draft.measureCount}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  measureCount: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className={`w-full h-10 rounded-xl border px-3 text-sm tabular-nums ${inputBg}`}
            />
          </label>
        </div>

        {/* Time Signature & Compound mode */}
        <div className="space-y-2">
          <span className="block text-xs font-medium">Métrica y Pulso</span>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              min={1}
              max={16}
              aria-label="Numerador"
              value={draft.timeSignature.numerator}
              onChange={(e) =>
                updateTimeSignature(
                  Number(e.target.value) || 1,
                  draft.timeSignature.denominator,
                )
              }
              className={`w-16 h-10 rounded-xl border px-2 text-center text-sm font-bold tabular-nums ${inputBg}`}
            />
            <span className="text-lg font-bold">/</span>
            <select
              aria-label="Denominador"
              value={draft.timeSignature.denominator}
              onChange={(e) =>
                updateTimeSignature(
                  draft.timeSignature.numerator,
                  Number(e.target.value) as BeatDenominator,
                )
              }
              className={`h-10 rounded-xl border px-3 text-sm font-bold tabular-nums ${inputBg}`}
            >
              {DENOMINATORS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            {compound && (
              <div className="flex items-center gap-1 ml-auto">
                <button
                  type="button"
                  onClick={() => updateBeatUnit('eighth')}
                  className={`h-9 px-2.5 rounded-lg text-xs font-semibold ${
                    draft.beatUnit === 'eighth' ? 'bg-amber-400 text-zinc-950' : chipBg
                  }`}
                >
                  Corcheas ({draft.timeSignature.numerator})
                </button>
                <button
                  type="button"
                  onClick={() => updateBeatUnit('dotted-quarter')}
                  className={`h-9 px-2.5 rounded-lg text-xs font-semibold ${
                    draft.beatUnit === 'dotted-quarter'
                      ? 'bg-amber-400 text-zinc-950'
                      : chipBg
                  }`}
                >
                  Pulso comp. ({draft.timeSignature.numerator / 3})
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Hybrid Agogic / BPM */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">Agógico / BPM inicial</span>
            <span className="text-xs font-bold text-amber-400">
              {draft.agogicTerm ?? 'Personalizado'}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {AGOGIC_RANGES.map((r) => (
              <button
                key={r.term}
                type="button"
                onClick={() => selectAgogic(r.term)}
                className={`h-8 px-2.5 rounded-lg text-xs font-semibold transition ${
                  draft.agogicTerm === r.term ? 'bg-amber-400 text-zinc-950' : chipBg
                }`}
              >
                {r.term}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 pt-1">
            {[-5, -1].map((delta) => (
              <button
                key={delta}
                type="button"
                onClick={() => updateBpm(draft.bpm + delta)}
                className={`h-10 px-3 rounded-xl text-xs font-bold tabular-nums ${chipBg}`}
              >
                {delta}
              </button>
            ))}
            <input
              type="number"
              min={20}
              max={300}
              aria-label="BPM inicial"
              value={draft.bpm}
              onChange={(e) => updateBpm(Number(e.target.value) || 20)}
              className={`flex-1 h-10 rounded-xl border px-3 text-center text-base font-extrabold tabular-nums ${inputBg}`}
            />
            {[1, 5].map((delta) => (
              <button
                key={delta}
                type="button"
                onClick={() => updateBpm(draft.bpm + delta)}
                className={`h-10 px-3 rounded-xl text-xs font-bold tabular-nums ${chipBg}`}
              >
                +{delta}
              </button>
            ))}
          </div>
        </div>

        {/* Tempo Ramp */}
        <div className="space-y-2">
          <span className="block text-xs font-medium">Transición de tempo</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDraft({ ...draft, ramp: { type: 'constant' } })}
              className={`h-9 px-3 rounded-xl text-xs font-semibold ${
                draft.ramp.type === 'constant' ? 'bg-amber-400 text-zinc-950' : chipBg
              }`}
            >
              Constante
            </button>
            <button
              type="button"
              onClick={() =>
                setDraft({
                  ...draft,
                  ramp: {
                    type: 'linear',
                    targetBpm: draft.ramp.type === 'linear' ? draft.ramp.targetBpm : draft.bpm,
                  },
                })
              }
              className={`h-9 px-3 rounded-xl text-xs font-semibold ${
                draft.ramp.type === 'linear' ? 'bg-amber-400 text-zinc-950' : chipBg
              }`}
            >
              Accelerando / Ritardando
            </button>
          </div>

          {draft.ramp.type === 'linear' && (
            <label className="flex items-center gap-3 text-xs font-medium pt-1">
              <span>BPM final al terminar la sección:</span>
              <input
                type="number"
                min={20}
                max={300}
                value={draft.ramp.targetBpm}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    ramp: { type: 'linear', targetBpm: clampBpm(Number(e.target.value) || 20) },
                  })
                }
                className={`w-24 h-10 rounded-xl border px-3 text-center text-sm font-bold tabular-nums ${inputBg}`}
              />
            </label>
          )}
        </div>

        {/* Accent Pattern */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">
              Acentos (toca cada pulso para cambiar nivel)
            </span>
          </div>

          {presets.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {presets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    setDraft({ ...draft, accentPattern: [...preset.pattern] })
                  }
                  className={`h-7 px-2.5 rounded-lg text-xs font-semibold ${chipBg}`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            {normalizeAccentPattern(draft.accentPattern, beatsCount).map((lvl, idx) => {
              const color =
                lvl === 3
                  ? 'bg-amber-400 text-zinc-950 border-amber-300'
                  : lvl === 2
                    ? 'bg-sky-400 text-zinc-950 border-sky-300'
                    : lvl === 1
                      ? chipBg + ' border-zinc-600'
                      : 'bg-zinc-950/50 text-zinc-500 border-zinc-800';
              const label = lvl === 3 ? 'Fuerte' : lvl === 2 ? 'Medio' : lvl === 1 ? 'Normal' : 'Mudo';

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => cycleAccent(idx)}
                  className={`min-w-[3rem] flex-1 h-11 rounded-xl border px-2 flex flex-col items-center justify-center text-xs font-bold ${color}`}
                >
                  <span>{idx + 1}</span>
                  <span className="text-[10px] font-medium opacity-80">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Save */}
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className={`h-11 px-4 rounded-xl text-sm font-semibold ${chipBg}`}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onSave(draft)}
            className="h-11 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-sm font-bold text-zinc-950"
          >
            Guardar sección
          </button>
        </div>
      </div>
    </div>
  );
}

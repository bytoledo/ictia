import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react';
import type { ResolvedSectionBlock } from '../../core/types';

interface SectionListProps {
  sections: ResolvedSectionBlock[];
  selectedSectionId: string;
  playingSectionId: string | undefined;
  loopingSectionId: string | null;
  isDark: boolean;
  onSelectSection: (sectionId: string) => void;
  onPlayFromSection: (sectionIndex: number) => void;
  onToggleLoopSection: (sectionIndex: number, sectionId: string) => void;
  onEditSection: (sectionId: string) => void;
  onDuplicateSection: (sectionIndex: number) => void;
  onMoveSection: (fromIndex: number, toIndex: number) => void;
  onDeleteSection: (sectionIndex: number) => void;
  onAddSection: () => void;
}

export function SectionList({
  sections,
  selectedSectionId,
  playingSectionId,
  loopingSectionId,
  isDark,
  onSelectSection,
  onPlayFromSection,
  onToggleLoopSection,
  onEditSection,
  onDuplicateSection,
  onMoveSection,
  onDeleteSection,
  onAddSection,
}: SectionListProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const cardBg = isDark
    ? 'bg-zinc-900/90 border-zinc-800 text-zinc-100'
    : 'bg-white border-zinc-300 text-zinc-900 shadow-sm';
  const mutedText = isDark ? 'text-zinc-400' : 'text-zinc-600';
  const actionBtn = isDark
    ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 disabled:opacity-30'
    : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-800 disabled:opacity-30';
  const menuBg = isDark
    ? 'bg-zinc-900 border-zinc-700 text-zinc-100'
    : 'bg-white border-zinc-300 text-zinc-900 shadow-lg';

  return (
    <section
      aria-label="Bloques de compases"
      className={`rounded-2xl border p-3 sm:p-4 space-y-3 ${cardBg}`}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider text-amber-500">
          Estructura ({sections.length})
        </h2>
        <button
          type="button"
          onClick={onAddSection}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 px-3 py-2 text-xs font-bold text-zinc-950 active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Añadir sección
        </button>
      </div>

      <div className="space-y-2">
        {sections.map((section, idx) => {
          const isActivePlaying = playingSectionId === section.id;
          const isSelected = selectedSectionId === section.id;
          const isLooping = loopingSectionId === section.id;
          const isMenuOpen = openMenuId === section.id;

          let rowBorder = isDark
            ? 'border-zinc-800 bg-zinc-950/60'
            : 'border-zinc-200 bg-zinc-50';
          if (isActivePlaying) {
            rowBorder = isDark
              ? 'border-amber-400 bg-amber-500/10'
              : 'border-amber-500 bg-amber-50';
          } else if (isSelected) {
            rowBorder = isDark
              ? 'border-zinc-600 bg-zinc-900'
              : 'border-zinc-400 bg-white';
          }

          const tempoText =
            section.ramp.type === 'linear'
              ? `${section.bpm} → ${section.ramp.targetBpm} BPM`
              : `${section.bpm} BPM`;

          return (
            <div
              key={section.id}
              onClick={() => {
                onSelectSection(section.id);
                setOpenMenuId(null);
              }}
              className={`rounded-xl border p-3 transition cursor-pointer ${rowBorder}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-amber-400/15 px-1.5 py-0.5 text-xs font-bold tabular-nums text-amber-400">
                      c. {section.startMeasure}–{section.endMeasure}
                    </span>
                    <span className="font-semibold text-sm truncate">
                      {section.name}
                    </span>
                    {isLooping && (
                      <span className="rounded-full bg-sky-400/20 px-2 py-0.5 text-[10px] font-bold text-sky-400">
                        Bucle
                      </span>
                    )}
                  </div>

                  <div
                    className={`mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs ${mutedText}`}
                  >
                    <span className="font-bold tabular-nums">
                      {section.timeSignature.numerator}/
                      {section.timeSignature.denominator}
                    </span>
                    {section.agogicTerm && <span>· {section.agogicTerm}</span>}
                    <span className="tabular-nums">· {tempoText}</span>
                    <span>· {section.measureCount} comp.</span>
                  </div>
                </div>

                {/* Clean 2-button action cluster: Play + More menu */}
                <div
                  className="relative flex items-center gap-1.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onPlayFromSection(idx)}
                    aria-label={`Reproducir desde ${section.name}`}
                    title="Arrancar desde aquí"
                    className="h-10 w-10 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 flex items-center justify-center active:scale-95"
                  >
                    <Play className="h-4 w-4 fill-current" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setOpenMenuId(isMenuOpen ? null : section.id)
                    }
                    aria-label={`Más opciones para ${section.name}`}
                    aria-expanded={isMenuOpen}
                    className={`h-10 w-10 rounded-xl flex items-center justify-center active:scale-95 ${actionBtn}`}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>

                  {isMenuOpen && (
                    <div
                      className={`absolute right-0 top-11 z-20 w-44 rounded-xl border p-1.5 space-y-0.5 ${menuBg}`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenuId(null);
                          onEditSection(section.id);
                        }}
                        className="w-full h-9 px-2.5 rounded-lg text-xs font-medium flex items-center gap-2 hover:bg-amber-400/15"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar sección
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenuId(null);
                          onToggleLoopSection(idx, section.id);
                        }}
                        className="w-full h-9 px-2.5 rounded-lg text-xs font-medium flex items-center gap-2 hover:bg-amber-400/15"
                      >
                        <Repeat className="h-3.5 w-3.5 text-sky-400" />
                        {isLooping ? 'Quitar bucle' : 'Repetir en bucle'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenuId(null);
                          onDuplicateSection(idx);
                        }}
                        className="w-full h-9 px-2.5 rounded-lg text-xs font-medium flex items-center gap-2 hover:bg-amber-400/15"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Duplicar
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          setOpenMenuId(null);
                          onMoveSection(idx, idx - 1);
                        }}
                        className="w-full h-9 px-2.5 rounded-lg text-xs font-medium flex items-center gap-2 hover:bg-amber-400/15 disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                        Subir
                      </button>
                      <button
                        type="button"
                        disabled={idx === sections.length - 1}
                        onClick={() => {
                          setOpenMenuId(null);
                          onMoveSection(idx, idx + 1);
                        }}
                        className="w-full h-9 px-2.5 rounded-lg text-xs font-medium flex items-center gap-2 hover:bg-amber-400/15 disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                        Bajar
                      </button>
                      <button
                        type="button"
                        disabled={sections.length <= 1}
                        onClick={() => {
                          setOpenMenuId(null);
                          onDeleteSection(idx);
                        }}
                        className="w-full h-9 px-2.5 rounded-lg text-xs font-medium flex items-center gap-2 text-rose-400 hover:bg-rose-500/15 disabled:opacity-35"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Eliminar
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

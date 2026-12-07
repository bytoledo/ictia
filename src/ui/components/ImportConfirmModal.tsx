import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { resolveSections } from '../../core/timeline';
import type { PieceRoutine } from '../../core/types';

interface ImportConfirmModalProps {
  routine: PieceRoutine;
  isDark: boolean;
  onConfirm: (finalRoutine: PieceRoutine) => void;
  onCancel: () => void;
}

export function ImportConfirmModal({
  routine,
  isDark,
  onConfirm,
  onCancel,
}: ImportConfirmModalProps) {
  const [title, setTitle] = useState(routine.title);

  const resolved = resolveSections(routine.sections);
  const totalMeasures = resolved[resolved.length - 1]?.endMeasure ?? 0;

  const panelBg = isDark
    ? 'bg-zinc-900 border-zinc-700 text-zinc-100'
    : 'bg-white border-zinc-300 text-zinc-900';
  const inputBg = isDark
    ? 'bg-zinc-950 border-zinc-700 text-zinc-100'
    : 'bg-zinc-50 border-zinc-300 text-zinc-900';
  const subBg = isDark
    ? 'bg-zinc-950/60 border-zinc-800 text-zinc-300'
    : 'bg-zinc-50 border-zinc-200 text-zinc-700';
  const chipBg = isDark
    ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
    : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-800';

  const handleSave = () => {
    const trimmed = title.trim() || routine.title;
    onConfirm({
      ...routine,
      id: crypto.randomUUID(),
      title: trimmed,
      updatedAt: Date.now(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Guardar obra recibida"
    >
      <div
        className={`w-full max-w-md rounded-t-2xl sm:rounded-2xl border p-4 sm:p-5 space-y-4 ${panelBg}`}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">Guardar obra</h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancelar"
            className={`h-9 w-9 rounded-lg flex items-center justify-center ${chipBg}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className={`rounded-xl border p-3 text-xs space-y-1 ${subBg}`}>
          <div className="font-semibold text-amber-400">Obra lista para importar</div>
          <div>
            {resolved.length} {resolved.length === 1 ? 'sección' : 'secciones'} · {totalMeasures} compases en total
          </div>
        </div>

        <label className="block space-y-1.5 text-xs font-medium">
          <span>Nombre de la obra (puedes cambiarlo antes de guardar)</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
            className={`w-full h-11 rounded-xl border px-3 text-sm font-semibold ${inputBg}`}
          />
        </label>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className={`h-11 px-4 rounded-xl text-sm font-semibold ${chipBg}`}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="h-11 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-sm font-bold text-zinc-950 inline-flex items-center gap-1.5"
          >
            <Check className="h-4 w-4" />
            Guardar obra
          </button>
        </div>
      </div>
    </div>
  );
}

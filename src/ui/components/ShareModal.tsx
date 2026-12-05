import { useRef, useState } from 'react';
import { Check, Copy, Download, Link2, Upload, X } from 'lucide-react';
import {
  encodeRoutineToHash,
  exportRoutineToJson,
  importRoutineFromJson,
} from '../../core/serialization';
import type { PieceRoutine } from '../../core/types';

interface ShareModalProps {
  routine: PieceRoutine;
  isDark: boolean;
  onImportRoutine: (imported: PieceRoutine) => void;
  onClose: () => void;
}

export function ShareModal({
  routine,
  isDark,
  onImportRoutine,
  onClose,
}: ShareModalProps) {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const shareUrl = `${window.location.origin}${window.location.pathname}${encodeRoutineToHash(routine)}`;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setError('No se pudo copiar al portapapeles en este navegador.');
    }
  };

  const handleDownloadJson = () => {
    const json = exportRoutineToJson(routine);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const slug =
      routine.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-|-$/g, '') || 'rutina';

    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.ictia.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      const imported = importRoutineFromJson(text);
      onImportRoutine({
        ...imported,
        id: crypto.randomUUID(),
        updatedAt: Date.now(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al importar el archivo.');
    }
  };

  const panelBg = isDark
    ? 'bg-zinc-900 border-zinc-700 text-zinc-100'
    : 'bg-white border-zinc-300 text-zinc-900';
  const subBg = isDark
    ? 'bg-zinc-950 border-zinc-800 text-zinc-300'
    : 'bg-zinc-50 border-zinc-300 text-zinc-700';
  const chipBg = isDark
    ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
    : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-800';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Compartir e importar rutinas"
    >
      <div
        className={`w-full max-w-md rounded-t-2xl sm:rounded-2xl border p-4 sm:p-5 space-y-4 ${panelBg}`}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">Compartir y Respaldar</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className={`h-9 w-9 rounded-lg flex items-center justify-center ${chipBg}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Shareable URL */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <Link2 className="h-4 w-4 text-amber-400" />
            <span>Enlace directo para compartir (alumnos / colegas)</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              onFocus={(e) => e.target.select()}
              className={`flex-1 h-10 rounded-xl border px-3 text-xs truncate ${subBg}`}
            />
            <button
              type="button"
              onClick={() => void handleCopyUrl()}
              className="h-10 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
            >
              {copiedUrl ? (
                <>
                  <Check className="h-4 w-4" /> Copiado
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" /> Copiar
                </>
              )}
            </button>
          </div>
        </div>

        {/* JSON Export / Import */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={handleDownloadJson}
            className={`h-11 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${chipBg}`}
          >
            <Download className="h-4 w-4" />
            Exportar .json
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`h-11 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${chipBg}`}
          >
            <Upload className="h-4 w-4" />
            Importar .json
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs text-rose-400">
            {error}
          </p>
        )}

        <p className="text-[11px] text-zinc-400">
          Atajos de teclado / pedal Bluetooth cuando la app tiene el foco: <code className="text-zinc-200">Space</code> Play/Stop, <code className="text-zinc-200">←/→</code> o <code className="text-zinc-200">PgUp/PgDn</code> cambiar sección, <code className="text-zinc-200">R</code> reiniciar.
        </p>
      </div>
    </div>
  );
}

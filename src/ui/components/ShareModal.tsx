import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import {
  Camera,
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  QrCode,
  Upload,
  X,
} from 'lucide-react';
import {
  decodeRoutineFromInput,
  encodeRoutineToHash,
  exportRoutineToJson,
  importRoutineFromJson,
} from '../../core/serialization';
import type { PieceRoutine } from '../../core/types';

interface ShareModalProps {
  routine: PieceRoutine;
  isDark: boolean;
  onRoutineReceived: (imported: PieceRoutine) => void;
  onClose: () => void;
}

type ShareTab = 'share' | 'import';

export function ShareModal({
  routine,
  isDark,
  onRoutineReceived,
  onClose,
}: ShareModalProps) {
  const [tab, setTab] = useState<ShareTab>('share');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scanCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const qrImageInputRef = useRef<HTMLInputElement | null>(null);

  const shareUrl = `${window.location.origin}${window.location.pathname}${encodeRoutineToHash(routine)}`;

  // Render QR code when on "share" tab
  useEffect(() => {
    if (tab !== 'share' || !qrCanvasRef.current) return;
    void QRCode.toCanvas(qrCanvasRef.current, shareUrl, {
      width: 210,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#09090b',
        light: '#ffffff',
      },
    }).catch(() => {
      setError('No se pudo generar el código QR para esta obra.');
    });
  }, [tab, shareUrl]);

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsScanning(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleTabChange = (nextTab: ShareTab) => {
    setError(null);
    if (nextTab !== 'import') {
      stopCamera();
    }
    setTab(nextTab);
  };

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

  const handleJsonFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      const imported = importRoutineFromJson(text);
      onRoutineReceived(imported);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al importar el archivo.');
    }
  };

  const startCameraScan = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('La cámara no está disponible en este navegador.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setIsScanning(true);

      window.requestAnimationFrame(() => {
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        void videoRef.current.play();

        const tick = () => {
          const video = videoRef.current;
          const canvas = scanCanvasRef.current;
          if (!video || !canvas || !streamRef.current) return;

          if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const code = jsQR(imageData.data, imageData.width, imageData.height);
              if (code?.data) {
                const decoded = decodeRoutineFromInput(code.data);
                if (decoded) {
                  stopCamera();
                  onRoutineReceived(decoded);
                  return;
                }
              }
            }
          }
          rafRef.current = requestAnimationFrame(tick);
        };

        rafRef.current = requestAnimationFrame(tick);
      });
    } catch {
      stopCamera();
      setError('No se pudo acceder a la cámara. Revisa los permisos o sube una imagen del QR.');
    }
  };

  const handleQrImageFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);

    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setError('No se pudo procesar la imagen.');
        return;
      }
      ctx.drawImage(bitmap, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      if (!code?.data) {
        setError('No se detectó ningún código QR válido en la imagen.');
        return;
      }
      const decoded = decodeRoutineFromInput(code.data);
      if (!decoded) {
        setError('El código QR no contiene una obra válida de Ictia.');
        return;
      }
      onRoutineReceived(decoded);
    } catch {
      setError('No se pudo leer la imagen seleccionada.');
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Compartir e importar rutinas"
    >
      <div
        className={`w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border p-4 sm:p-5 space-y-4 ${panelBg}`}
      >
        <div className="flex items-center justify-between gap-2">
          <div
            role="tablist"
            className={`inline-flex rounded-xl p-0.5 border ${
              isDark
                ? 'bg-zinc-950 border-zinc-800'
                : 'bg-zinc-100 border-zinc-300'
            }`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'share'}
              onClick={() => handleTabChange('share')}
              className={`h-8 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
                tab === 'share' ? 'bg-amber-400 text-zinc-950' : ''
              }`}
            >
              <QrCode className="h-3.5 w-3.5" />
              Compartir
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'import'}
              onClick={() => handleTabChange('import')}
              className={`h-8 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
                tab === 'import' ? 'bg-amber-400 text-zinc-950' : ''
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              Importar
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Cerrar"
            className={`h-9 w-9 rounded-lg flex items-center justify-center ${chipBg}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {tab === 'share' ? (
          <div className="space-y-4">
            <div className="flex flex-col items-center justify-center rounded-2xl bg-white p-4">
              <canvas ref={qrCanvasRef} className="rounded-lg" />
              <p className="mt-2 text-xs font-semibold text-zinc-700 text-center">
                {routine.title}
              </p>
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

            <button
              type="button"
              onClick={handleDownloadJson}
              className={`w-full h-11 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${chipBg}`}
            >
              <Download className="h-4 w-4" />
              Descargar respaldo .json
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {isScanning ? (
              <div className="space-y-2">
                <div className="relative overflow-hidden rounded-2xl border border-amber-400/60 bg-black aspect-square max-h-64 mx-auto">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="h-full w-full object-cover"
                  />
                  <canvas ref={scanCanvasRef} className="hidden" />
                </div>
                <button
                  type="button"
                  onClick={stopCamera}
                  className={`w-full h-10 rounded-xl text-xs font-semibold ${chipBg}`}
                >
                  Detener cámara
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void startCameraScan()}
                className="w-full h-12 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <Camera className="h-4 w-4" />
                Escanear QR con cámara
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => qrImageInputRef.current?.click()}
                className={`h-11 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${chipBg}`}
              >
                <ImageIcon className="h-4 w-4" />
                Imagen QR
              </button>

              <button
                type="button"
                onClick={() => jsonInputRef.current?.click()}
                className={`h-11 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${chipBg}`}
              >
                <Upload className="h-4 w-4" />
                Archivo .json
              </button>
            </div>

            <input
              ref={qrImageInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleQrImageFile(e)}
              className="hidden"
            />
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleJsonFile(e)}
              className="hidden"
            />
          </div>
        )}

        {error && (
          <p className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs text-rose-400">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

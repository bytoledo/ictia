import { useEffect, useMemo, useState } from 'react';
import {
  ListMusic,
  Moon,
  Music2,
  Plus,
  QrCode,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { SoundTimbre } from './audio/soundBank';
import { decodeRoutineFromHash } from './core/serialization';
import { resolveSections } from './core/timeline';
import type { PieceRoutine, SectionBlock } from './core/types';
import {
  DEFAULT_PREFERENCES,
  deleteRoutine,
  getPreferences,
  savePreferences,
  saveRoutine,
  seedDemoIfEmpty,
  type AppMode,
  type UserPreferences,
} from './storage/db';
import {
  createBlankRoutine,
  createSectionBlock,
  DEMO_ROUTINE,
} from './storage/presets';
import { BeatDisplay } from './ui/components/BeatDisplay';
import { FixedMetronomePanel } from './ui/components/FixedMetronomePanel';
import { ImportConfirmModal } from './ui/components/ImportConfirmModal';
import { PracticeTools } from './ui/components/PracticeTools';
import { SectionEditor } from './ui/components/SectionEditor';
import { SectionList } from './ui/components/SectionList';
import { ShareModal } from './ui/components/ShareModal';
import { TransportBar } from './ui/components/TransportBar';
import { useMetronome } from './ui/hooks/useMetronome';
import { useShortcuts } from './ui/hooks/useShortcuts';
import { useWakeLock } from './ui/hooks/useWakeLock';

type MobileTab = 'stand' | 'structure' | 'studio';

export default function App() {
  const [routines, setRoutines] = useState<PieceRoutine[]>([DEMO_ROUTINE]);
  const [activeRoutineId, setActiveRoutineId] = useState<string>(DEMO_ROUTINE.id);
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    DEMO_ROUTINE.sections[0].id,
  );
  const [loopingSectionId, setLoopingSectionId] = useState<string | null>(null);
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<PieceRoutine | null>(null);
  const [mobileTab, setMobileTab] = useState<MobileTab>('stand');

  const metronome = useMetronome();

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const [loadedRoutines, loadedPrefs] = await Promise.all([
        seedDemoIfEmpty(),
        getPreferences(),
      ]);
      if (!mounted) return;

      const sharedFromHash = decodeRoutineFromHash(window.location.hash);
      const targetId =
        loadedRoutines.find((r) => r.id === loadedPrefs.activeRoutineId)?.id ??
        loadedRoutines[0]?.id ??
        DEMO_ROUTINE.id;

      if (sharedFromHash) {
        setPendingImport(sharedFromHash);
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}`,
        );
      }

      setRoutines(loadedRoutines);
      setPrefs(loadedPrefs);
      metronome.setVolume(loadedPrefs.volume);
      metronome.setTimbre(loadedPrefs.timbre);
      setActiveRoutineId(targetId);

      const active = loadedRoutines.find((r) => r.id === targetId);
      if (active?.sections[0]) {
        setSelectedSectionId(active.sections[0].id);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [metronome]);

  const activeRoutine = useMemo(
    () => routines.find((r) => r.id === activeRoutineId) ?? routines[0] ?? DEMO_ROUTINE,
    [routines, activeRoutineId],
  );

  const resolvedSections = useMemo(
    () => resolveSections(activeRoutine.sections),
    [activeRoutine.sections],
  );

  const isFixedMode = prefs.mode === 'fixed';

  const buildFixedRoutine = (fixedSection: SectionBlock): PieceRoutine => ({
    id: 'fixed-pulse-routine',
    version: 1,
    title: 'Pulso Fijo',
    countInMeasures: 0,
    sections: [{ ...fixedSection, measureCount: 1 }],
    speedTrainer: {
      enabled: false,
      startSectionId: fixedSection.id,
      endSectionId: fixedSection.id,
      bpmIncrement: 5,
      loopsPerStep: 2,
      maxBpmOffset: 0,
    },
    gapClick: { enabled: false, playMeasures: 3, muteMeasures: 1 },
    updatedAt: 0,
  });

  const fixedRoutine = useMemo(
    () => buildFixedRoutine(prefs.fixedSection),
    [prefs.fixedSection],
  );

  const resolvedFixedSections = useMemo(
    () => resolveSections(fixedRoutine.sections),
    [fixedRoutine.sections],
  );

  const selectedIndex = useMemo(() => {
    const idx = resolvedSections.findIndex((s) => s.id === selectedSectionId);
    return idx >= 0 ? idx : 0;
  }, [resolvedSections, selectedSectionId]);

  const activeFrameSection = useMemo(() => {
    if (isFixedMode) {
      return resolvedFixedSections[0];
    }
    if (metronome.currentFrame) {
      return (
        resolvedSections.find((s) => s.id === metronome.currentFrame?.event.sectionId) ??
        resolvedSections[selectedIndex]
      );
    }
    return resolvedSections[selectedIndex];
  }, [
    isFixedMode,
    resolvedFixedSections,
    metronome.currentFrame,
    resolvedSections,
    selectedIndex,
  ]);

  const updateRoutine = (next: PieceRoutine) => {
    const stamped = { ...next, updatedAt: Date.now() };
    setRoutines((prev) => prev.map((r) => (r.id === stamped.id ? stamped : r)));
    void saveRoutine(stamped);
  };

  const updatePrefs = (patch: Partial<UserPreferences>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    void savePreferences(next);
  };

  const handleTogglePlay = () => {
    if (metronome.status === 'playing') {
      metronome.stop();
      setLoopingSectionId(null);
      return;
    }
    if (isFixedMode) {
      void metronome.start(fixedRoutine, { loopSectionIndex: 0 });
      return;
    }
    void metronome.start(activeRoutine, {
      startSectionIndex: selectedIndex,
      loopSectionIndex: loopingSectionId
        ? resolvedSections.findIndex((s) => s.id === loopingSectionId)
        : undefined,
    });
  };

  const handleModeChange = (mode: AppMode) => {
    if (mode === prefs.mode) return;
    metronome.stop();
    setLoopingSectionId(null);
    updatePrefs({ mode });
  };

  const handleFixedSectionChange = (nextSection: SectionBlock) => {
    updatePrefs({ fixedSection: nextSection });
    if (isFixedMode && metronome.status === 'playing') {
      metronome.updateLiveRoutine(buildFixedRoutine(nextSection));
    }
  };

  const handleSendFixedToPiece = (fixedSec: SectionBlock) => {
    metronome.stop();
    const newSec = createSectionBlock({
      name: `Sección ${activeRoutine.sections.length + 1}`,
      measureCount: 8,
      timeSignature: fixedSec.timeSignature,
      beatUnit: fixedSec.beatUnit,
      accentPattern: [...fixedSec.accentPattern],
      agogicTerm: fixedSec.agogicTerm,
      bpm: fixedSec.bpm,
    });
    updateRoutine({
      ...activeRoutine,
      sections: [...activeRoutine.sections, newSec],
    });
    setSelectedSectionId(newSec.id);
    updatePrefs({ mode: 'structural' });
    setMobileTab('structure');
  };

  const handlePlayFromSection = (sectionIndex: number) => {
    const sec = resolvedSections[sectionIndex];
    if (!sec) return;
    setSelectedSectionId(sec.id);
    setLoopingSectionId(null);
    void metronome.start(activeRoutine, { startSectionIndex: sectionIndex });
  };

  const handleToggleLoopSection = (sectionIndex: number, sectionId: string) => {
    if (loopingSectionId === sectionId && metronome.status === 'playing') {
      metronome.stop();
      setLoopingSectionId(null);
      return;
    }
    setSelectedSectionId(sectionId);
    setLoopingSectionId(sectionId);
    void metronome.start(activeRoutine, { loopSectionIndex: sectionIndex });
  };

  const handlePrevSection = () => {
    const nextIdx = Math.max(0, selectedIndex - 1);
    const sec = resolvedSections[nextIdx];
    if (!sec) return;
    setSelectedSectionId(sec.id);
    if (metronome.status === 'playing') {
      void metronome.start(activeRoutine, { startSectionIndex: nextIdx });
    }
  };

  const handleNextSection = () => {
    const nextIdx = Math.min(resolvedSections.length - 1, selectedIndex + 1);
    const sec = resolvedSections[nextIdx];
    if (!sec) return;
    setSelectedSectionId(sec.id);
    if (metronome.status === 'playing') {
      void metronome.start(activeRoutine, { startSectionIndex: nextIdx });
    }
  };

  const handleRestartSection = () => {
    const currentIdx = metronome.currentFrame
      ? Math.max(
          0,
          resolvedSections.findIndex((s) => s.id === metronome.currentFrame?.event.sectionId),
        )
      : selectedIndex;
    void metronome.start(activeRoutine, {
      startSectionIndex: currentIdx,
      loopSectionIndex: loopingSectionId ? currentIdx : undefined,
    });
  };

  const handleCreateRoutine = () => {
    metronome.stop();
    const created = createBlankRoutine(`Obra ${routines.length + 1}`);
    setRoutines((prev) => [created, ...prev]);
    setActiveRoutineId(created.id);
    setSelectedSectionId(created.sections[0].id);
    updatePrefs({ activeRoutineId: created.id });
    void saveRoutine(created);
  };

  const handleDeleteRoutine = () => {
    if (routines.length <= 1) return;
    metronome.stop();
    const remaining = routines.filter((r) => r.id !== activeRoutine.id);
    setRoutines(remaining);
    const nextActive = remaining[0];
    setActiveRoutineId(nextActive.id);
    setSelectedSectionId(nextActive.sections[0]?.id ?? '');
    updatePrefs({ activeRoutineId: nextActive.id });
    void deleteRoutine(activeRoutine.id);
  };

  const handleResetDemo = () => {
    metronome.stop();
    const freshDemo: PieceRoutine = {
      ...DEMO_ROUTINE,
      updatedAt: Date.now(),
    };
    setRoutines((prev) => {
      const exists = prev.some((r) => r.id === freshDemo.id);
      return exists
        ? prev.map((r) => (r.id === freshDemo.id ? freshDemo : r))
        : [freshDemo, ...prev];
    });
    setActiveRoutineId(freshDemo.id);
    setSelectedSectionId(freshDemo.sections[0].id);
    updatePrefs({ activeRoutineId: freshDemo.id });
    void saveRoutine(freshDemo);
  };

  const handleAddSection = () => {
    const last = activeRoutine.sections[activeRoutine.sections.length - 1];
    const nextSection = createSectionBlock({
      name: `Sección ${activeRoutine.sections.length + 1}`,
      timeSignature: last?.timeSignature,
      beatUnit: last?.beatUnit,
      bpm: last?.bpm ?? 100,
    });
    updateRoutine({
      ...activeRoutine,
      sections: [...activeRoutine.sections, nextSection],
    });
    setSelectedSectionId(nextSection.id);
    setEditingSectionId(nextSection.id);
  };

  const handleDuplicateSection = (idx: number) => {
    const source = activeRoutine.sections[idx];
    if (!source) return;
    const copy: SectionBlock = {
      ...source,
      id: crypto.randomUUID(),
      name: `${source.name} (copia)`,
      accentPattern: [...source.accentPattern],
      ramp: { ...source.ramp },
    };
    const nextSections = [...activeRoutine.sections];
    nextSections.splice(idx + 1, 0, copy);
    updateRoutine({ ...activeRoutine, sections: nextSections });
    setSelectedSectionId(copy.id);
  };

  const handleMoveSection = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= activeRoutine.sections.length) return;
    const nextSections = [...activeRoutine.sections];
    const [moved] = nextSections.splice(fromIdx, 1);
    nextSections.splice(toIdx, 0, moved);
    updateRoutine({ ...activeRoutine, sections: nextSections });
  };

  const handleDeleteSection = (idx: number) => {
    if (activeRoutine.sections.length <= 1) return;
    const removed = activeRoutine.sections[idx];
    const nextSections = activeRoutine.sections.filter((_, i) => i !== idx);
    updateRoutine({ ...activeRoutine, sections: nextSections });
    if (removed?.id === selectedSectionId) {
      setSelectedSectionId(nextSections[Math.max(0, idx - 1)].id);
    }
  };

  const handleSaveSection = (updated: SectionBlock) => {
    const nextSections = activeRoutine.sections.map((s) =>
      s.id === updated.id ? updated : s,
    );
    updateRoutine({ ...activeRoutine, sections: nextSections });
    setEditingSectionId(null);
  };

  const isDark = prefs.theme === 'dark';
  const editingSection = activeRoutine.sections.find((s) => s.id === editingSectionId);

  useWakeLock(metronome.status === 'playing');

  useShortcuts({
    onTogglePlay: handleTogglePlay,
    onPrevSection: handlePrevSection,
    onNextSection: handleNextSection,
    onRestartSection: handleRestartSection,
    disabled: Boolean(editingSection) || isShareOpen || Boolean(pendingImport),
  });

  const handleConfirmImport = (imported: PieceRoutine) => {
    metronome.stop();
    setRoutines((prev) => [imported, ...prev]);
    setActiveRoutineId(imported.id);
    setSelectedSectionId(imported.sections[0]?.id ?? '');
    updatePrefs({ activeRoutineId: imported.id, mode: 'structural' });
    void saveRoutine(imported);
    setPendingImport(null);
    setMobileTab('structure');
  };

  const cardBg = isDark
    ? 'bg-zinc-900/90 border-zinc-800 text-zinc-100'
    : 'bg-white border-zinc-300 text-zinc-900 shadow-sm';
  const chipBg = isDark
    ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
    : 'bg-zinc-200 hover:bg-zinc-300 text-zinc-900';
  const selectBg = isDark
    ? 'bg-zinc-900 border-zinc-700 text-zinc-100'
    : 'bg-zinc-50 border-zinc-300 text-zinc-900';

  const pieceBar = (
    <div className={`rounded-2xl border p-3 flex flex-wrap items-center justify-between gap-2 ${cardBg}`}>
      <select
        aria-label="Seleccionar obra"
        value={activeRoutine.id}
        onChange={(e) => {
          metronome.stop();
          const nextId = e.target.value;
          setActiveRoutineId(nextId);
          updatePrefs({ activeRoutineId: nextId });
          const found = routines.find((r) => r.id === nextId);
          if (found?.sections[0]) {
            setSelectedSectionId(found.sections[0].id);
          }
        }}
        className={`flex-1 min-w-[140px] h-10 rounded-xl border px-3 text-xs sm:text-sm font-semibold truncate ${selectBg}`}
      >
        {routines.map((r) => (
          <option key={r.id} value={r.id}>
            {r.title}
          </option>
        ))}
      </select>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleCreateRoutine}
          className={`h-10 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1 ${chipBg}`}
        >
          <Plus className="h-4 w-4" />
          <span>Nueva obra</span>
        </button>

        {routines.length > 1 && (
          <button
            type="button"
            onClick={handleDeleteRoutine}
            title="Eliminar obra actual"
            aria-label="Eliminar obra actual"
            className={`h-10 w-10 rounded-xl inline-flex items-center justify-center hover:text-rose-400 ${chipBg}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div
      className={`min-h-dvh transition-colors ${
        isDark ? 'bg-zinc-950 text-zinc-50' : 'bg-zinc-100 text-zinc-950'
      }`}
    >
      {/* Clean 1-line Header */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md pt-[env(safe-area-inset-top)] ${
          isDark ? 'bg-zinc-950/85 border-zinc-800' : 'bg-white/85 border-zinc-300'
        }`}
      >
        <div className="mx-auto max-w-6xl px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0">
              <svg
                viewBox="0 0 64 64"
                className="h-6 w-6 rounded-md border border-zinc-800"
                aria-hidden="true"
              >
                <rect width="64" height="64" rx="14" fill="#09090b" />
                <path
                  d="M22 14V46Q32 30 48 31Q43 21 35 16"
                  fill="none"
                  stroke="#fafafa"
                  strokeWidth="4.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="48" cy="31" r="3.6" fill="#38bdf8" />
                <circle cx="22" cy="46" r="5.6" fill="#f59e0b" />
              </svg>
              <span className="text-base font-black tracking-tight text-amber-400">
                ICTIA
              </span>
            </div>
            <div
              role="tablist"
              aria-label="Modo de metrónomo"
              className={`inline-flex rounded-xl p-0.5 border ${
                isDark
                  ? 'bg-zinc-900 border-zinc-800'
                  : 'bg-zinc-100 border-zinc-300'
              }`}
            >
              <button
                type="button"
                role="tab"
                aria-selected={!isFixedMode}
                onClick={() => handleModeChange('structural')}
                className={`h-8 px-2.5 rounded-lg text-xs font-bold transition ${
                  !isFixedMode
                    ? 'bg-amber-400 text-zinc-950'
                    : isDark
                      ? 'text-zinc-400 hover:text-zinc-100'
                      : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                Estructural
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isFixedMode}
                onClick={() => handleModeChange('fixed')}
                className={`h-8 px-2.5 rounded-lg text-xs font-bold transition ${
                  isFixedMode
                    ? 'bg-amber-400 text-zinc-950'
                    : isDark
                      ? 'text-zinc-400 hover:text-zinc-100'
                      : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                Pulso Fijo
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsShareOpen(true)}
              title="Compartir o importar por QR / JSON"
              aria-label="Compartir o importar por QR"
              className={`h-9 px-2.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold ${chipBg}`}
            >
              <QrCode className="h-4 w-4 text-amber-400" />
              <span className="hidden sm:inline">QR / Compartir</span>
            </button>

            <button
              type="button"
              onClick={() => updatePrefs({ theme: isDark ? 'light' : 'dark' })}
              aria-label="Cambiar tema"
              title="Cambiar tema oscuro/claro"
              className={`h-9 w-9 rounded-xl inline-flex items-center justify-center ${chipBg}`}
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content: Single focused view on mobile (< lg), 2-column Split View on desktop/tablet */}
      <main className="mx-auto max-w-6xl px-3 sm:px-5 py-4 pb-[calc(5.75rem+env(safe-area-inset-bottom))] lg:pb-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Stand / Atril Column */}
        <div
          className={`lg:col-span-5 lg:sticky lg:top-16 ${
            mobileTab === 'stand'
              ? 'min-h-[calc(100dvh-13.5rem)] lg:min-h-0 flex flex-col justify-between gap-4 pb-2 lg:pb-0'
              : 'hidden lg:flex lg:flex-col lg:gap-3'
          }`}
        >
          {!isFixedMode ? (
            <button
              type="button"
              onClick={() => setMobileTab('structure')}
              className={`lg:hidden w-full px-1 py-1.5 flex items-center justify-between text-xs ${
                isDark ? 'text-zinc-400' : 'text-zinc-600'
              }`}
            >
              <span className="font-semibold truncate">{activeRoutine.title}</span>
              <span className="text-amber-400 font-bold shrink-0">
                Cambiar obra →
              </span>
            </button>
          ) : (
            <div className="lg:hidden px-1 py-1.5 text-xs font-semibold text-zinc-400 flex items-center justify-between">
              <span>Modo Pulso Fijo</span>
              <button
                type="button"
                onClick={() => setMobileTab('structure')}
                className="text-amber-400 font-bold"
              >
                Ajustar tempo →
              </button>
            </div>
          )}

          <BeatDisplay
            status={metronome.status}
            frame={metronome.currentFrame}
            fallbackSection={activeFrameSection}
            isDark={isDark}
            onResume={() => void metronome.resume()}
          />

          <TransportBar
            status={metronome.status}
            canNavigatePrev={!isFixedMode && selectedIndex > 0}
            canNavigateNext={
              !isFixedMode && selectedIndex < resolvedSections.length - 1
            }
            countInMeasures={isFixedMode ? 0 : activeRoutine.countInMeasures}
            timbre={prefs.timbre}
            volume={prefs.volume}
            isDark={isDark}
            onTogglePlay={handleTogglePlay}
            onPrevSection={handlePrevSection}
            onNextSection={handleNextSection}
            onRestartSection={handleRestartSection}
            onCountInChange={(count) => {
              if (!isFixedMode) {
                updateRoutine({ ...activeRoutine, countInMeasures: count });
              }
            }}
            onTimbreChange={(timbre: SoundTimbre) => {
              metronome.setTimbre(timbre);
              updatePrefs({ timbre });
            }}
            onVolumeChange={(volume: number) => {
              metronome.setVolume(volume);
              updatePrefs({ volume });
            }}
          />
        </div>

        {/* Structure / Fixed Pulse + Studio Column */}
        <div
          className={`lg:col-span-7 space-y-3 ${
            mobileTab !== 'stand' ? 'block' : 'hidden lg:block'
          }`}
        >
          {isFixedMode ? (
            <div className={mobileTab === 'structure' ? 'block' : 'hidden lg:block'}>
              <FixedMetronomePanel
                section={prefs.fixedSection}
                isDark={isDark}
                onChange={handleFixedSectionChange}
                onSendToPiece={handleSendFixedToPiece}
              />
            </div>
          ) : (
            <div
              className={`space-y-3 ${
                mobileTab === 'structure' ? 'block' : 'hidden lg:block'
              }`}
            >
              {pieceBar}
              <SectionList
                sections={resolvedSections}
                selectedSectionId={selectedSectionId}
                playingSectionId={metronome.currentFrame?.event.sectionId}
                loopingSectionId={loopingSectionId}
                isDark={isDark}
                onSelectSection={setSelectedSectionId}
                onPlayFromSection={handlePlayFromSection}
                onToggleLoopSection={handleToggleLoopSection}
                onEditSection={setEditingSectionId}
                onDuplicateSection={handleDuplicateSection}
                onMoveSection={handleMoveSection}
                onDeleteSection={handleDeleteSection}
                onAddSection={handleAddSection}
              />
            </div>
          )}

          <div className={mobileTab === 'studio' ? 'block space-y-3' : 'hidden lg:block space-y-3'}>
            {/* Mobile Sound & Count-in Card */}
            <section
              aria-label="Sonido y cuenta previa"
              className={`lg:hidden rounded-2xl border p-4 space-y-3 ${cardBg}`}
            >
              <h2 className="text-sm font-bold uppercase tracking-wider text-amber-500">
                Sonido y Cuenta
              </h2>

              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="font-medium">Timbre</span>
                <select
                  aria-label="Timbre en estudio"
                  value={prefs.timbre}
                  onChange={(e) => {
                    const timbre = e.target.value as SoundTimbre;
                    metronome.setTimbre(timbre);
                    updatePrefs({ timbre });
                  }}
                  className={`h-9 rounded-xl border px-3 text-xs font-semibold ${selectBg}`}
                >
                  <option value="mechanical">Mecánico</option>
                  <option value="woodblock">Madera</option>
                  <option value="soft">Fieltro</option>
                  <option value="digital">Digital</option>
                </select>
              </div>

              {!isFixedMode && (
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="font-medium">Cuenta previa</span>
                  <div className="flex items-center gap-1.5">
                    {[0, 1, 2].map((count) => (
                      <button
                        key={count}
                        type="button"
                        onClick={() =>
                          updateRoutine({ ...activeRoutine, countInMeasures: count })
                        }
                        className={`h-9 w-9 rounded-xl font-bold transition ${
                          activeRoutine.countInMeasures === count
                            ? 'bg-amber-400 text-zinc-950'
                            : chipBg
                        }`}
                      >
                        {count}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <label className="flex items-center justify-between gap-3 text-xs">
                <span className="font-medium inline-flex items-center gap-1.5">
                  <Volume2 className="h-4 w-4 text-amber-500" />
                  Volumen
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={prefs.volume}
                  onChange={(e) => {
                    const volume = Number(e.target.value);
                    metronome.setVolume(volume);
                    updatePrefs({ volume });
                  }}
                  aria-label="Volumen en estudio"
                  className="w-40 accent-amber-400"
                />
              </label>
            </section>

            {!isFixedMode && (
              <PracticeTools
                sections={resolvedSections}
                speedTrainer={activeRoutine.speedTrainer}
                gapClick={activeRoutine.gapClick}
                isDark={isDark}
                onChangeSpeedTrainer={(speedTrainer) =>
                  updateRoutine({ ...activeRoutine, speedTrainer })
                }
                onChangeGapClick={(gapClick) =>
                  updateRoutine({ ...activeRoutine, gapClick })
                }
              />
            )}

            <div className={`rounded-2xl border p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2 ${cardBg}`}>
              <span className="text-xs font-medium opacity-80">
                Obras, respaldo y obra de ejemplo
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsShareOpen(true)}
                  className={`h-9 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${chipBg}`}
                >
                  <QrCode className="h-3.5 w-3.5 text-amber-400" />
                  Compartir / Importar
                </button>
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className={`h-9 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${chipBg}`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restaurar ejemplo
                </button>
              </div>
            </div>

            <footer className="px-1 pt-1 pb-2 text-[11px] opacity-60 flex flex-wrap items-center justify-between gap-2">
              <span>
                Ictia · Por{' '}
                <a
                  href="https://github.com/bytoledo/ictia"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-amber-400"
                >
                  Enrique Toledo (@bytoledo)
                </a>
              </span>
              <span>Web Audio API · Offline PWA</span>
            </footer>
          </div>
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navegación móvil"
        className={`lg:hidden fixed bottom-0 inset-x-0 z-30 border-t backdrop-blur-md pb-[env(safe-area-inset-bottom)] ${
          isDark
            ? 'bg-zinc-950/90 border-zinc-800'
            : 'bg-white/90 border-zinc-300'
        }`}
      >
        <div className="grid grid-cols-3 h-15">
          <button
            type="button"
            onClick={() => setMobileTab('stand')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
              mobileTab === 'stand'
                ? 'text-amber-400'
                : isDark
                  ? 'text-zinc-400'
                  : 'text-zinc-600'
            }`}
          >
            <Music2 className="h-5 w-5" />
            <span>Atril</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('structure')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
              mobileTab === 'structure'
                ? 'text-amber-400'
                : isDark
                  ? 'text-zinc-400'
                  : 'text-zinc-600'
            }`}
          >
            <ListMusic className="h-5 w-5" />
            <span>{isFixedMode ? 'Pulso' : 'Obra'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('studio')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
              mobileTab === 'studio'
                ? 'text-amber-400'
                : isDark
                  ? 'text-zinc-400'
                  : 'text-zinc-600'
            }`}
          >
            <SlidersHorizontal className="h-5 w-5" />
            <span>Estudio</span>
          </button>
        </div>
      </nav>

      {editingSection && (
        <SectionEditor
          section={editingSection}
          isDark={isDark}
          onSave={handleSaveSection}
          onClose={() => setEditingSectionId(null)}
        />
      )}

      {isShareOpen && (
        <ShareModal
          routine={activeRoutine}
          isDark={isDark}
          onRoutineReceived={(received) => {
            setIsShareOpen(false);
            setPendingImport(received);
          }}
          onClose={() => setIsShareOpen(false)}
        />
      )}

      {pendingImport && (
        <ImportConfirmModal
          routine={pendingImport}
          isDark={isDark}
          onConfirm={handleConfirmImport}
          onCancel={() => setPendingImport(null)}
        />
      )}
    </div>
  );
}

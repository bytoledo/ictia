import type { SoundTimbre } from '../audio/soundBank';
import type { PieceRoutine, SectionBlock } from '../core/types';
import { createSectionBlock, DEMO_ROUTINE } from './presets';

const DB_NAME = 'ictia-db';
const DB_VERSION = 1;
const ROUTINES_STORE = 'routines';
const SETTINGS_STORE = 'settings';
const PREFS_KEY = 'user-preferences';

export type AppMode = 'structural' | 'fixed';

export interface UserPreferences {
  theme: 'dark' | 'light';
  timbre: SoundTimbre;
  volume: number;
  activeRoutineId?: string;
  mode: AppMode;
  fixedSection: SectionBlock;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  timbre: 'mechanical',
  volume: 0.85,
  activeRoutineId: DEMO_ROUTINE.id,
  mode: 'structural',
  fixedSection: createSectionBlock({
    id: 'fixed-pulse',
    name: 'Pulso Fijo',
    measureCount: 1,
    timeSignature: { numerator: 4, denominator: 4 },
    beatUnit: 'quarter',
    accentPattern: [3, 1, 2, 1],
    agogicTerm: 'Moderato',
    bpm: 112,
  }),
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not supported'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(ROUTINES_STORE)) {
        db.createObjectStore(ROUTINES_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
        db.createObjectStore(SETTINGS_STORE, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = executor(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error('IndexedDB transaction failed'));
        tx.oncomplete = () => db.close();
      }),
  );
}

export async function listRoutines(): Promise<PieceRoutine[]> {
  try {
    const items = await runTx<PieceRoutine[]>(ROUTINES_STORE, 'readonly', (store) =>
      store.getAll(),
    );
    return items.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [DEMO_ROUTINE];
  }
}

export async function saveRoutine(routine: PieceRoutine): Promise<void> {
  const updated: PieceRoutine = { ...routine, updatedAt: Date.now() };
  try {
    await runTx(ROUTINES_STORE, 'readwrite', (store) => store.put(updated));
  } catch {
    // Ignore storage quota / private-mode errors gracefully
  }
}

export async function deleteRoutine(id: string): Promise<void> {
  try {
    await runTx(ROUTINES_STORE, 'readwrite', (store) => store.delete(id));
  } catch {
    // Ignore
  }
}

export async function seedDemoIfEmpty(): Promise<PieceRoutine[]> {
  const existing = await listRoutines();
  if (existing.length > 0) {
    return existing;
  }
  await saveRoutine(DEMO_ROUTINE);
  return [DEMO_ROUTINE];
}

export async function getPreferences(): Promise<UserPreferences> {
  try {
    const row = await runTx<{ key: string; value: UserPreferences } | undefined>(
      SETTINGS_STORE,
      'readonly',
      (store) => store.get(PREFS_KEY),
    );
    return row ? { ...DEFAULT_PREFERENCES, ...row.value } : DEFAULT_PREFERENCES;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export async function savePreferences(prefs: UserPreferences): Promise<void> {
  try {
    await runTx(SETTINGS_STORE, 'readwrite', (store) =>
      store.put({ key: PREFS_KEY, value: prefs }),
    );
  } catch {
    // Ignore
  }
}

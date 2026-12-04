# Arquitectura Técnica y Especificación Funcional Completa

Este documento define la arquitectura de software, el modelo de datos y todas las funcionalidades del **Metrónomo Estructural Programable (PWA para iPadOS)**.

---

## 1. Principios de Arquitectura

1. **Núcleo puro desacoplado (`src/core/`):** Toda la lógica musical (numeración global de compases, agrupación de acentos, rampas de tempo, *Speed Trainer*, *Gap Click* y serialización) vive en TypeScript puro sin dependencias de React ni del DOM, permitiendo pruebas unitarias deterministas con `Vitest`.
2. **Audio desacoplado de la UI (`src/audio/`):** El *Lookahead Scheduler* corre con un *Web Worker* como reloj (`25 ms`) y programa eventos directamente en `AudioContext.currentTime` con una ventana de antelación de `100 ms`. La interfaz visual lee una cola de eventos sincronizada mediante `requestAnimationFrame`.
3. **Offline-first & Dual Deploy:** Persistencia en `IndexedDB`, caché completo mediante *Service Worker* (`vite-plugin-pwa`) y configuración de `BASE_PATH` para convivir en **Cloudflare Pages** (`/`) y **GitHub Pages** (`/nombre-repo/`).

---

## 2. Estructura de Proyecto Propuesta

```text
├── docs/
│   ├── resumen-ejecutivo.md
│   └── arquitectura-y-especificacion.md
├── public/
│   └── icons/                    # Íconos PWA (192x192, 512x512, apple-touch-icon)
├── src/
│   ├── core/                     # Lógica musical pura (100 % testeable)
│   │   ├── types.ts              # Modelo de datos del secuenciador
│   │   ├── agogic.ts             # Mapeo de términos agógicos ↔ rangos BPM
│   │   ├── timeline.ts           # Generación de pulsos, rampas, Speed Trainer y Gap Click
│   │   ├── accents.ts            # Presets y validación de acentos irregulares
│   │   └── serialization.ts      # Export/Import .json y compresión en URL
│   ├── audio/                    # Motor Web Audio API
│   │   ├── scheduler.worker.ts   # Temporizador en Web Worker (evita throttling)
│   │   ├── soundBank.ts          # Síntesis procedural (3 niveles de acento + timbres)
│   │   └── audioEngine.ts        # Lookahead Scheduler + gestión de AudioContext en iPadOS
│   ├── storage/                  # Persistencia local
│   │   ├── db.ts                 # Wrapper ligero de IndexedDB (obras y ajustes)
│   │   └── presets.ts            # Obra de ejemplo precargada para demo/portafolio
│   ├── ui/
│   │   ├── hooks/
│   │   │   ├── useMetronome.ts   # Puente reactivo entre AudioEngine y React
│   │   │   ├── useWakeLock.ts    # Screen Wake Lock API (evita bloqueo en atril)
│   │   │   └── useShortcuts.ts   # Atajos configurables (teclado / pedal Bluetooth)
│   │   ├── components/
│   │   │   ├── TransportBar.tsx  # Controles grandes (Play/Stop, Prev/Next, Restart)
│   │   │   ├── BeatDisplay.tsx   # Indicador de compás global, pulso y tempo actual
│   │   │   ├── SectionList.tsx   # Lista encadenada de bloques con arranque directo
│   │   │   ├── SectionEditor.tsx # Editor de compás, agógico/BPM, acentos y rampa
│   │   │   ├── PracticeTools.tsx # Controles de Speed Trainer y Gap Click
│   │   │   └── ShareModal.tsx    # Exportar/Importar .json y enlace URL
│   │   └── App.tsx
│   └── main.tsx
├── tests/                        # Pruebas unitarias (Vitest)
├── vite.config.ts                # Config con BASE_PATH y vite-plugin-pwa
└── package.json
```

---

## 3. Modelo de Datos (`src/core/types.ts`)

```ts
export type BeatDenominator = 2 | 4 | 8 | 16;

export interface TimeSignature {
  numerator: number;         // Ej. 4, 3, 5, 6, 7
  denominator: BeatDenominator;
}

/** Define qué figura equivale a 1 pulso de BPM (clave en compases compuestos como 6/8). */
export type BeatUnit = 'quarter' | 'dotted-quarter' | 'eighth' | 'half';

/** 0 = silencio (Gap/mudo), 1 = pulso normal, 2 = acento secundario, 3 = acento principal */
export type AccentLevel = 0 | 1 | 2 | 3;

export type AgogicTerm =
  | 'Largo' | 'Adagio' | 'Andante' | 'Moderato'
  | 'Allegretto' | 'Allegro' | 'Vivace' | 'Presto';

export type TempoRamp =
  | { type: 'constant' }
  | { type: 'linear'; targetBpm: number }; // Accelerando (target > bpm) o Ritardando (target < bpm)

export interface SectionBlock {
  id: string;
  name: string;                  // Ej. "Exposición", "Puente"
  measureCount: number;          // Cantidad de compases del bloque
  timeSignature: TimeSignature;
  beatUnit: BeatUnit;
  /** Longitud igual a la cantidad de pulsos/subdivisiones del compás */
  accentPattern: AccentLevel[];
  agogicTerm?: AgogicTerm;
  bpm: number;                   // BPM inicial de la sección
  ramp: TempoRamp;
}

export interface SpeedTrainerConfig {
  enabled: boolean;
  startSectionId: string;
  endSectionId: string;
  bpmIncrement: number;          // Ej. +5 BPM
  loopsPerStep: number;          // Cada cuántas repeticiones sube
  maxBpmOffset: number;          // Límite de incremento (ej. +30 BPM sobre el original)
}

export interface GapClickConfig {
  enabled: boolean;
  playMeasures: number;          // Ej. 3 compases sonando
  muteMeasures: number;          // Ej. 1 compás en silencio
}

export interface PieceRoutine {
  id: string;
  version: 1;
  title: string;
  composer?: string;
  countInMeasures: number;       // Compases de cuenta previa (0, 1 o 2)
  sections: SectionBlock[];
  speedTrainer: SpeedTrainerConfig;
  gapClick: GapClickConfig;
  updatedAt: number;
}
```

---

## 4. Especificación Completa de Funciones

### A. Secuenciador Estructural por Bloques
* **Encadenamiento automático:** Al agregar, editar o reordenar secciones, el sistema recalcula en tiempo real los rangos globales (`c. 1–20`, `c. 21–60`, etc.).
* **Operaciones sobre bloques:** Crear, duplicar (crucial para agilizar la captura en iPad), reordenar, eliminar y renombrar.
* **Arranque directo y navegación:** Botón de *Play* desde cualquier sección sin perder la numeración global del compás, además de botones rápidos de *Sección anterior / siguiente* y *Reiniciar sección actual*.
* **Cuenta previa (*Count-in*):** Configurable (0, 1 o 2 compases) tomando la métrica, acentos y BPM inicial de la sección desde la que se arranca.

### B. Selector Híbrido Agógico / BPM y Rampas
* **Tabla Agógica Estándar:** Selector rápido con rangos clásicos (ej. *Adagio* `66–76`, *Andante* `76–108`, *Moderato* `108–120`, *Allegro* `120–156`, *Presto* `168–200`), con ajuste fino numérico y botones `-5 / -1 / +1 / +5`.
* **Rampas (*Accelerando* / *Ritardando*):** Interpolación lineal **pulso por pulso** desde `bpm` inicial hasta `targetBpm` a lo largo de todos los pulsos de la sección, recalculando el intervalo exacto en segundos (`60 / currentBpm`) para cada clic programado en el scheduler.

### C. Acentos Irregulares y Compases Compuestos
* **Agrupación flexible:** Cada compás define un arreglo `accentPattern` donde el usuario puede alternar cada pulso entre Principal (`3`), Secundario (`2`), Normal (`1`) o Silencio (`0`).
* **Presets integrados:**
  * `5/4` o `5/8`: `3+2` (`[3,1,1,2,1]`) y `2+3` (`[3,1,2,1,1]`).
  * `7/8`: `2+2+3` (`[3,1,2,1,2,1,1]`) y `3+2+2` (`[3,1,1,2,1,2,1]`).
  * `6/8`: Modo binario (2 pulsos con negra con puntillo) o modo subdividido (6 corcheas `3+3`).

### D. Herramientas de Estudio Avanzado
* **Speed Trainer (Modo Bucle):** Selecciona un rango de secciones (o una sola), reproduce en bucle y aumenta el tempo en `bpmIncrement` cada `loopsPerStep` repeticiones hasta alcanzar `maxBpmOffset`, mostrando el progreso actual en pantalla (`+10 BPM`).
* **Gap Click:** Alterna ciclos de `N` compases audibles y `M` compases silenciados (el conteo visual de compás/pulso sigue activo para comprobar si el intérprete mantuvo el pulso interno al volver el sonido).

### E. Motor de Audio y Comportamiento en iPadOS
* **Lookahead Scheduler:**
  * Worker cada `25 ms` → programa notas hasta `currentTime + 0.100 s`.
  * Síntesis procedural en memoria (sin descargar archivos `.mp3`/`.wav` externos) con al menos 2–3 timbres seleccionables (ej. *Click digital*, *Woodblock*, *Clave suave*).
* **Desbloqueo y recuperación en Safari:** Botón inicial de arranque desbloquea `AudioContext.resume()`. Si iPadOS interrumpe la sesión (ej. llamada o cambio de app), la UI detecta el estado `suspended`/`interrupted` y permite reanudar con un toque.

### F. UX de Atril, Split View y Pedales Bluetooth
* **Diseño adaptable (`320 px` a `1366 px`):**
  * En **Split View (1/3 de pantalla en iPad)** se muestra una vista compacta priorizando: número de compás gigante, indicador visual de pulso/acento, BPM actual y barra de transporte con botones táctiles grandes (`>= 48x48 px`).
  * Modo **Alto Contraste** (oscuro para escenario/estudio con poca luz y claro para luz natural).
* **Screen Wake Lock:** Se activa automáticamente durante la reproducción para evitar que el iPad apague la pantalla en medio de una obra.
* **Pedales Bluetooth:** Mapeo configurable de teclas (`Space`, `ArrowLeft`, `ArrowRight`, `PageUp`, `PageDown`) para *Play/Pause*, *Sección anterior/siguiente* y *Reiniciar sección* cuando la PWA tiene el foco activo.

### G. Persistencia y Compartir Rutinas
* **Almacenamiento local (`IndexedDB`):** Guardado automático de obras, historial reciente y preferencias (timbre, tema, atajos).
* **Obra demo precargada:** Al abrir por primera vez, incluye una rutina de ejemplo lista para reproducir en 1 clic.
* **Exportación / Importación:**
  * Archivo `.json` validado (para respaldos, obras largas o bibliotecas completas).
  * Enlace **URL compartible** (rutina serializada y comprimida en el hash `#r=...`) para que un profesor envíe un ejercicio al alumno por WhatsApp/AirDrop/correo y este lo abra directo en su iPad.

---

## 5. Flujo de Datos en Ejecución

```mermaid
flowchart LR
    UI["React UI (Editor / Transporte)"] -->|PieceRoutine| TL["core/timeline.ts"]
    TL -->|Secuencia de eventos| AE["audio/audioEngine.ts"]
    WK["scheduler.worker.ts (25ms)"] -->|Tick| AE
    AE -->|Lookahead 100ms| WA["Web Audio API (Osciladores/Gain)"]
    AE -->|VisualBeatQueue| RAF["requestAnimationFrame -> BeatDisplay"]
```

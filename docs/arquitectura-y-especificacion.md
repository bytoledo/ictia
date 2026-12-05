# Technical Architecture & Feature Specification

This document defines the software architecture, domain model, and full feature set of **Ictia** (Programmable Structural Metronome PWA).

---

## 1. Architectural Principles

1. **Pure Domain Core (`src/core/`):** All musical logic (chained global measure numbering, accent grouping, tempo ramps, *Speed Trainer*, *Gap Click*, and serialization) lives in pure TypeScript with zero React or DOM dependencies, enabling deterministic unit testing with `Vitest`.
2. **Decoupled Audio Engine (`src/audio/`):** A *Web Worker* clock (`25 ms`) drives a `100 ms` *Lookahead Scheduler* targeting `AudioContext.currentTime`. The UI reads a synchronized `VisualBeatQueue` via `requestAnimationFrame`.
3. **Offline-First & Dual Deploy:** `IndexedDB` persistence, full offline caching via `vite-plugin-pwa` across desktop and mobile browsers, and configurable `BASE_PATH` for both **Cloudflare Pages** (`/`) and **GitHub Pages** (`/ictia/`).

---

## 2. Project Structure

```text
├── docs/
│   ├── resumen-ejecutivo.md
│   ├── arquitectura-y-especificacion.md
│   └── plan-de-desarrollo.md
├── public/
│   ├── favicon.svg
│   └── icons/                    # PWA & iPadOS PNG icons (180, 192, 512)
├── src/
│   ├── core/                     # Pure musical logic (unit-tested)
│   │   ├── types.ts
│   │   ├── agogic.ts
│   │   ├── accents.ts
│   │   ├── timeline.ts
│   │   └── serialization.ts
│   ├── audio/                    # Web Audio API engine
│   │   ├── scheduler.worker.ts
│   │   ├── soundBank.ts
│   │   └── audioEngine.ts
│   ├── storage/                  # IndexedDB & demo presets
│   │   ├── db.ts
│   │   └── presets.ts
│   └── ui/
│       ├── hooks/                # useMetronome, useWakeLock, useShortcuts
│       └── components/           # BeatDisplay, TransportBar, SectionList, SectionEditor, PracticeTools, ShareModal
├── tests/                        # Vitest suite
├── vite.config.ts
└── package.json
```

---

## 3. Data Flow

```mermaid
flowchart LR
    UI["React UI (Editor / Transport)"] -->|PieceRoutine| TL["core/timeline.ts"]
    TL -->|Beat Events| AE["audio/audioEngine.ts"]
    WK["scheduler.worker.ts (25ms)"] -->|Tick| AE
    AE -->|Lookahead 100ms| WA["Web Audio API (Oscillators/Gain)"]
    AE -->|VisualBeatQueue| RAF["requestAnimationFrame -> BeatDisplay"]
```

# Ictia — Programmable Structural Metronome

**Ictia** is a cross-platform Progressive Web App (PWA) metronome engineered for practicing complex repertoire—from solo piano to chamber ensembles—with meter changes, traditional agogic markings (*Andante*, *Allegro*, *Adagio*), and *accelerando* / *ritardando* tempo ramps. It runs offline on **desktop, Android, and iPadOS/iOS**, with a responsive layout suited for **tablet Split View** alongside sheet-music readers.

* **GitHub Pages Demo:** `https://bytoledo.github.io/ictia/`
* **Production PWA (Cloudflare Pages):** Connect `main` with build command `npm run build` and output directory `dist`

---

## Core Features

* **Measure-Block Sequencer:** Chainable sections (`m. 1–8`, `m. 9–12`, etc.) with automatic global measure numbering, direct playback from any section, section looping, and configurable count-in bars.
* **Hybrid Agogic / BPM Selector & Ramps:** Maps classical tempo markings (*Largo* through *Presto*) to standard BPM ranges with fine-grained adjustment and pulse-by-pulse linear interpolation for *accelerando* and *ritardando*.
* **Irregular & Compound Meters:** Built-in accent presets (`3+2`, `2+3`, `2+2+3`) and per-beat accent editing (`Primary`, `Secondary`, `Normal`, `Muted`), plus selectable **eighth-note subdivision** (default) or **dotted-quarter compound pulse** for `6/8`, `9/8`, and `12/8`.
* **Practice Tools:**
  * **Speed Trainer:** Progressive BPM increment in a loop across a selected range of sections.
  * **Gap Click:** Periodic measure muting while keeping visual beat/measure tracking active to train internal pulse stability.
* **Music-Stand & Hardware UX:** High-contrast dark/light themes, large touch targets for *Split View*, automatic *Screen Wake Lock*, Bluetooth page-turner pedal shortcuts (`Space`, `←/→`, `PgUp/PgDn`, `R`), offline `IndexedDB` persistence, and routine sharing via `.json` or compact URL hash (`#r=...`).

---

## Architecture

```mermaid
flowchart LR
    UI["React UI (Split View / Editor)"] -->|PieceRoutine| Core["src/core/ (Timeline, Ramps, Serialization)"]
    Core -->|TimelineBeatEvent[]| Engine["src/audio/audioEngine.ts"]
    Worker["scheduler.worker.ts (25ms)"] -->|Tick| Engine
    Engine -->|Lookahead 100ms| WebAudio["Web Audio API (Procedural Synthesis)"]
    Engine -->|VisualBeatFrame| RAF["requestAnimationFrame → BeatDisplay"]
    UI <-->|Offline| IDB["IndexedDB (src/storage/db.ts)"]
```

### Key Engineering Decisions
1. **Zero-Jitter Scheduling:** A dedicated *Web Worker* emits ticks every `25 ms` to avoid main-thread timer throttling, while the scheduler queues procedural Web Audio oscillators `100 ms` ahead on `AudioContext.currentTime`.
2. **100% Offline Cross-Platform PWA:** All audio clicks (`woodblock`, `digital`, `soft`) are synthesized procedurally in memory (zero external `.mp3`/`.wav` assets), bundled with a `Service Worker` via `vite-plugin-pwa` for full offline use and home-screen/desktop installation without native app store friction.
3. **Dual Deployment:** `vite.config.ts` reads `BASE_PATH` to build cleanly for `/` (Cloudflare Pages) or `/ictia/` (GitHub Pages).

---

## Local Development

```bash
npm install
npm run dev      # Start local dev server at http://localhost:5173
npm test         # Run Vitest unit tests
npm run lint     # Run ESLint
npm run build    # Type-check + build production bundle & Service Worker
```

### GitHub Pages Subpath Build (`/ictia/`)

```bash
BASE_PATH=/ictia/ npm run build
```

---

## Project Documentation

* [Executive Summary](docs/resumen-ejecutivo.md)
* [Architecture & Technical Specification](docs/arquitectura-y-especificacion.md)
* [Development Plan](docs/plan-de-desarrollo.md)

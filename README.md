<div align="center">

# ICTIA

**Deterministic Structural Metronome & Measure-Block Sequencer**

![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232A?style=flat&logo=react&logoColor=61DAFB)
![Web Audio API](https://img.shields.io/badge/Web%20Audio%20API-Zero--Jitter-000000?style=flat)
![PWA](https://img.shields.io/badge/PWA-Offline%20First-5A0FC8?style=flat&logo=pwa&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-14%20Unit%20Tests-6E9F18?style=flat&logo=vitest&logoColor=white)

Cross-platform offline-first structural metronome and measure-block sequencer engineered around a **Web Worker** lookahead scheduler and procedural **Web Audio API** synthesis.

[Live Demo](https://bytoledo.github.io/ictia/) • [Features](#features) • [Architecture](#architecture) • [Getting Started](#getting-started) • [Documentation](#documentation)

</div>

---

## Features

* **Zero-Jitter Audio Engine (`src/audio/`):**
  * Dedicated **Web Worker** driving a `100 ms` lookahead scheduler (`25 ms` tick) locked directly to hardware `AudioContext.currentTime`.
  * Procedural in-memory sound synthesis (`woodblock`, `digital`, `soft`) built with oscillators and exponential gain envelopes—zero external audio files or decoding latency.
* **Pure Domain Core (`src/core/`):**
  * Chained measure-block sequencing (`m. 1–8`, `m. 9–12`) with independent tempo, meter, and subdivision profiles per block.
  * Compound and irregular time signature presets (`5/4`, `7/8`, `6/8` in eighth-note or dotted-quarter pulse).
  * Pulse-by-pulse linear tempo interpolation for smooth *accelerando* and *ritardando* transitions, automated **Speed Trainer** loop stepping, and **Gap Click** muting.
* **Offline Persistence & Serialization (`src/storage/`):**
  * Local routine storage backed by **IndexedDB** with schema-validated `.json` export/import.
  * Serverless, UTF-8-safe **Base64URL** hash sharing (`#r=...`) for instant routine transfer via link.
* **Cross-Platform Stand UX (`src/ui/`):**
  * High-contrast responsive layout adapted for desktop, mobile, and tablet Split View.
  * Automatic **Screen Wake Lock** during active playback and **Bluetooth pedal** keyboard shortcuts (`Space`/`Enter`, `←`/`→`, `PgUp`/`PgDn`, `R`).

---

## Architecture

```mermaid
flowchart TD
    subgraph Worker["Background Thread (Web Worker)"]
        CLK["25ms High-Resolution Tick"]
    end

    subgraph Audio["Audio Layer (src/audio/)"]
        SCH["100ms Lookahead Scheduler"]
        SYN["Procedural Oscillator + Envelope Synth"]
        CTX["Web Audio API (AudioContext.currentTime)"]
    end

    subgraph Core["Domain & Persistence (src/core/ & src/storage/)"]
        SEQ["Pure TS Measure-Block Timeline"]
        IDB["IndexedDB + JSON / Base64URL (#r=...)"]
    end

    subgraph UI["Presentation Layer (React + Tailwind)"]
        VIEW["High-Contrast Stand UI + Split View"]
        INP["Touch Controls + Bluetooth Pedal Shortcuts"]
    end

    CLK -->|Tick Event| SCH
    SEQ -->|Pulse & Ramp Events| SCH
    SCH --> SYN
    SYN --> CTX
    VIEW <--> SEQ
    INP --> VIEW
    SEQ <--> IDB
```

### Keyboard & Pedal Shortcuts

| Key | Action |
| :--- | :--- |
| `Space` / `Enter` | Start / Stop playback |
| `←` / `PgUp` | Jump to previous section |
| `→` / `PgDn` | Jump to next section |
| `R` | Restart current section |

---

## Getting Started

1. **Clone the repository**

```bash
git clone https://github.com/bytoledo/ictia.git
cd ictia
```

2. **Install dependencies**

```bash
npm install
```

3. **Run verification & development server**

```bash
npm test      # 14 deterministic Vitest unit tests (timeline, ramps, serialization)
npm run lint  # ESLint static checks
npm run dev   # Start local Vite dev server
```

4. **Production & subpath build**

```bash
npm run build                    # TypeScript check + Vite bundle + Workbox Service Worker
BASE_PATH=/ictia/ npm run build  # Subpath build for GitHub Pages
```

---

## Documentation

| Document | Scope |
| :--- | :--- |
| [Executive Summary](docs/resumen-ejecutivo.md) | Problem statement, offline PWA rationale, and core capabilities. |
| [Architecture & Specification](docs/arquitectura-y-especificacion.md) | Web Worker timing model, procedural DSP graph, and domain schema. |
| [Development Plan](docs/plan-de-desarrollo.md) | Milestones, testing strategy, and deployment pipeline. |

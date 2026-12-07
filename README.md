<div align="center">

<img src="public/icons/icon-192.png" alt="ICTIA logo" width="84" />

# ICTIA

**Deterministic Structural & Fixed-Pulse Metronome PWA**

![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232A?style=flat&logo=react&logoColor=61DAFB)
![Web Audio API](https://img.shields.io/badge/Web%20Audio%20API-Zero--Jitter-000000?style=flat)
![PWA](https://img.shields.io/badge/PWA-Offline%20First-5A0FC8?style=flat&logo=pwa&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-15%20Unit%20Tests-6E9F18?style=flat&logo=vitest&logoColor=white)

Cross-platform offline-first structural and classic metronome engineered around a **Web Worker** lookahead scheduler, preloaded acoustic **WAV** samples + procedural **Web Audio API** synthesis, a **60fps Conducting Arc**, and compact **QR** routine sharing.

[Live Demo](https://bytoledo.github.io/ictia/) • [Features](#features) • [Install & Offline](#install-as-an-app--offline-use) • [Architecture](#architecture) • [Getting Started](#getting-started) • [Documentation](#documentation)

</div>

---

## Features

* **Zero-Jitter Audio Engine (`src/audio/`):**
  * Dedicated **Web Worker** driving a `100 ms` lookahead scheduler (`25 ms` tick) locked directly to hardware `AudioContext.currentTime`.
  * Hybrid **acoustic WAV + procedural DSP** sound bank: preloaded 16-bit 44.1 kHz mono PCM samples (`Mecánico` bell + pendulum strike, `Madera` woodblock) precached offline by the Service Worker, plus procedural `Fieltro` and `Digital` timbres and instant synthesis fallback.
  * Synchronous iOS/iPadOS Safari `AudioContext` unlock and `navigator.audioSession.type = 'playback'` support.
* **Dual Mode (`Estructural` | `Pulso Fijo`):**
  * **Structural Sequencer (`src/core/`):** Chained measure-block sequencing (`m. 1–8`, `m. 9–12`) with independent tempo, meter (`1–32` numerator), agogic markings (*Largo*–*Presto*), compound/irregular presets (`5/4`, `7/8`, `6/8` in eighth-note or dotted-quarter pulse), pulse-by-pulse linear *accelerando* / *ritardando* ramps, **Speed Trainer**, and **Gap Click**.
  * **Fixed Pulse (`FixedMetronomePanel`):** Live BPM, meter (`1–32`), accent, and **Tap Tempo** updates applied seamlessly on the next measure without stopping playback, plus one-tap export into a structural piece.
* **Offline Persistence & Compact QR Sharing (`src/storage/` & `src/core/serialization.ts`):**
  * Local routine storage backed by **IndexedDB** with schema-validated `.json` export/import.
  * Compact `v2` tuple wire format + **`lz-string`** compression (`#r=...`) for low-density **QR codes** (`qrcode`), in-app camera/image QR scanning (`jsQR`), and an editable **"Save Piece"** confirmation dialog.
* **Cross-Platform Stand UX (`src/ui/`):**
  * **60fps Conducting Arc** (`requestAnimationFrame` SVG Bezier pendulum) synced to beat duration and accent color.
  * Clean 3-tab mobile layout (`Atril` / `Obra` / `Estudio`) with safe-area support, plus 2-column desktop/tablet **Split View** layout.
  * Automatic **Screen Wake Lock** during active playback and **Bluetooth pedal** keyboard shortcuts (`Space`/`Enter`, `←`/`→`, `PgUp`/`PgDn`, `R`).

---

## Install as an App & Offline Use

**ICTIA** is an installable Progressive Web App (PWA) with zero app-store friction. Open [https://bytoledo.github.io/ictia/](https://bytoledo.github.io/ictia/) once while online and follow the steps for your device:

| Platform | How to Install |
| :--- | :--- |
| **iPhone / iPad (Safari)** | Tap **Share** (`↑`) → **Add to Home Screen**. Runs standalone and supports **iPad Split View** alongside sheet-music readers. *(On iOS < 17, keep the physical Silent Switch off for Web Audio).* |
| **Android (Chrome / Edge)** | Tap **⋮ Menu** → **Install app** (or **Add to Home screen**). |
| **Desktop (Chrome / Edge / Brave)** | Click the **Install** icon on the right side of the address bar (or **Menu → Install ICTIA**). |

### Offline Mode
After the first load, the **Workbox Service Worker** precaches the entire app bundle and all acoustic `.wav` samples locally, while **IndexedDB** persists your pieces, fixed-pulse settings, and preferences—allowing full rehearsal in **Airplane Mode** or venues without Wi-Fi.

---

## Architecture

```mermaid
flowchart TD
    subgraph Worker["Background Thread (Web Worker)"]
        CLK["25ms High-Resolution Tick"]
    end

    subgraph Audio["Audio Layer (src/audio/)"]
        SCH["100ms Lookahead Scheduler"]
        SYN["Acoustic WAV Buffers + Procedural DSP"]
        CTX["Web Audio API (AudioContext.currentTime)"]
    end

    subgraph Core["Domain & Persistence (src/core/ & src/storage/)"]
        SEQ["Pure TS Measure-Block Timeline"]
        IDB["IndexedDB + JSON / LZ-String QR (#r=...)"]
    end

    subgraph UI["Presentation Layer (React + Tailwind)"]
        VIEW["60fps Conducting Arc + Mobile/Split View UI"]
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
npm test      # 15 deterministic Vitest unit tests (timeline, ramps, QR/JSON serialization)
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
| [Architecture & Specification](docs/arquitectura-y-especificacion.md) | Web Worker timing model, DSP graph, and domain schema. |
| [Development Plan](docs/plan-de-desarrollo.md) | Milestones, testing strategy, and deployment pipeline. |

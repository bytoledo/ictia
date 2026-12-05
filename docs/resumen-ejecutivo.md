# Executive Summary: Programmable Structural Metronome (Cross-Platform PWA)

## 1. Purpose & Value Proposition
**Ictia** is a cross-platform Progressive Web App (PWA) metronome designed for practicing complex repertoire across desktop, tablet, and mobile—originally inspired by piano practice and scalable to any instrumentalist or ensemble.

Unlike conventional static-pulse metronomes, the tool operates as a **measure-range structural sequencer**, allowing musicians to map an entire piece into chained sections with their own time signature changes, traditional agogic indications (*Andante*, *Allegro*, *Adagio*), and dynamic tempo transitions.

---

## 2. Functional Architecture (Core Features)

* **Measure-Block Sequencer:** Chained section configuration (e.g., m. 1–20 in `4/4` *Andante* → m. 21–60 in `3/4` *Allegro* → m. 61–100 in `6/8` *Adagio*) with automatic global measure numbering, direct playback from any section, and configurable count-in measures.
* **Hybrid Agogic / BPM Selector:** Direct mapping from classical tempo terms to standard BPM ranges with fine adjustment and pulse-by-pulse linear interpolation for *accelerando* and *ritardando* ramps.
* **Advanced Practice Tools:**
  * Custom accent grouping for irregular and compound meters (e.g., `5/4` as `3+2`, `7/8` as `2+2+3`).
  * **Speed Trainer:** Progressive BPM increment in a loop over a range of sections.
  * **Gap Click:** Programmable measure muting to train internal pulse stability.
* **Music-Stand & Split View UX:** High-contrast interface legible at a distance, responsive across desktop, Android, and tablet *Split View* alongside sheet-music readers, with *Screen Wake Lock* support, large touch targets, and Bluetooth pedal support via standard keyboard shortcuts when focused.

> **MVP Scope:** The design focuses on linear block sequencing in the foreground (*Split View* / *Slide Over*). Features such as pickup measures (anacrusis), automatic metric modulations, repeat endings, and true background audio execution (restricted by iPadOS for PWAs) are outside the initial scope.

---

## 3. Tech Stack & Deployment Strategy

* **Audio Engine (Web Audio API):** *Lookahead Scheduler* decoupled from the rendering thread via a *Web Worker* to prevent timer throttling, ensuring sample-accurate timing through procedural synthesis and explicit `AudioContext` unlocking across desktop and mobile browsers.
* **Frontend (React + TypeScript + Tailwind CSS):** Modular architecture with local persistence (`IndexedDB`) and routine sharing via `.json` files and compact URL hashes (`#r=...`).
* **100% Offline PWA Deployment (HTTPS):** Zero-cost static hosting on **Cloudflare Pages** (`/`) and **GitHub Pages** (`/ictia/`) without requiring macOS hardware, Xcode, or an annual Apple Developer license.

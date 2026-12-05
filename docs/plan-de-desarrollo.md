# Development Plan: Ictia

This document outlines the locked architectural decisions and step-by-step implementation milestones for **Ictia**.

---

## 1. Locked Decisions

1. **Identity:** Project, GitHub repository (`bytoledo/ictia`), and PWA name: **Ictia**.
2. **Tech Stack:** **Vite + React + TypeScript + Vitest + Tailwind CSS** (`vite-plugin-pwa`).
3. **Compound Meter Convention:** Default to **eighth-note subdivision** (`6` beats in `6/8` with `3+3` accents), with **dotted-quarter compound pulse** selectable per section.
4. **Visual Theme:** High-contrast **dark mode** by default, with a light mode toggle.
5. **Deployment:** `main` branch deployed to **GitHub Pages** (`/ictia/`) via GitHub Actions and **Cloudflare Pages** (`/`).

---

## 2. Milestones

* **Step 0 — Repo & CI Setup:** Vite + React + TS + Tailwind + Vitest + `vite-plugin-pwa` + GitHub Actions CI/Pages.
* **Step 1 — Musical Core (`src/core/`):** Domain types, agogic mapping, accent presets, timeline builder (global measures, count-in, linear ramps, Speed Trainer, Gap Click), JSON/URL serialization, and Vitest suite.
* **Step 2 — Web Audio Engine (`src/audio/`):** Web Worker clock, procedural sound bank (`woodblock`, `digital`, `soft`), 100 ms Lookahead Scheduler, and mobile/desktop `AudioContext` unlock/interruption handling.
* **Step 3 — Persistence & Hook (`src/storage/`):** `IndexedDB` storage, preloaded demo routine, and `useMetronome` hook.
* **Step 4 — Music-Stand & Split View UI:** `BeatDisplay`, `TransportBar`, `SectionList`, `SectionEditor`, and responsive Split View layout.
* **Step 5 — Practice Tools & Hardware:** `PracticeTools` (Speed Trainer & Gap Click), `ShareModal` (`.json` & URL hash), `useWakeLock`, and `useShortcuts` for Bluetooth pedals.
* **Step 6 — PWA Packaging & Portfolio:** PNG icons (`180`, `192`, `512`), English documentation, dual-build verification, and GitHub + Cloudflare Pages deployment.

# Ictia — Metrónomo Estructural Programable

**Ictia** es una aplicación web progresiva (PWA) de metrónomo avanzado diseñada para estudiar repertorio pianístico y música de cámara con cambios de compás, términos agógicos (*Andante*, *Allegro*, *Adagio*) y rampas de *accelerando* / *ritardando*, optimizada para **iPadOS en Split View** junto a lectores de partituras como forScore.

* **Demo en GitHub Pages:** `https://bytoledo.github.io/ictia/`
* **Distribución PWA (Cloudflare Pages):** Conectar la rama `main` con build `npm run build` y directorio `dist/`

---

## Características Principales

* **Secuenciador por Bloques de Compases:** Encadenamiento de secciones (`c. 1–8`, `c. 9–12`, etc.) con numeración global automática, arranque directo desde cualquier sección, bucle por sección y cuenta previa (*count-in*).
* **Selector Híbrido Agógico / BPM + Rampas:** Mapeo de indicaciones clásicas (*Largo* a *Presto*) con ajuste fino y rampas de *accelerando* / *ritardando* interpoladas pulso por pulso.
* **Compases Irregulares y Compuestos:** Presets de acentos (`3+2`, `2+3`, `2+2+3`) y soporte en compases compuestos (`6/8`, `9/8`, `12/8`) para subdivisión en corcheas o pulso de negra con puntillo.
* **Herramientas de Estudio:**
  * **Speed Trainer:** Incremento progresivo de BPM en bucle sobre un rango de secciones.
  * **Gap Click:** Silenciamiento periódico de compases manteniendo el conteo visual del pulso.
* **UX de Atril y Hardware:** Alto contraste (oscuro/claro), botones táctiles amplios para *Split View*, *Screen Wake Lock* automático, soporte de pedales Bluetooth (`Space`, `←/→`, `PgUp/PgDn`, `R`), persistencia offline en `IndexedDB` y compartir rutinas vía `.json` o enlace URL (`#r=...`).

---

## Arquitectura

```mermaid
flowchart LR
    UI["React UI (Split View / Editor)"] -->|PieceRoutine| Core["src/core/ (Timeline, Rampas, Serialización)"]
    Core -->|TimelineBeatEvent[]| Engine["src/audio/audioEngine.ts"]
    Worker["scheduler.worker.ts (25ms)"] -->|Tick| Engine
    Engine -->|Lookahead 100ms| WebAudio["Web Audio API (Síntesis Procedural)"]
    Engine -->|VisualBeatFrame| RAF["requestAnimationFrame → BeatDisplay"]
    UI <-->|Offline| IDB["IndexedDB (src/storage/db.ts)"]
```

### Decisiones Técnicas Clave
1. **Precisión sin *jitter*:** Un *Web Worker* emite ticks cada `25 ms` para evitar el *throttling* de pestañas, mientras el scheduler programa osciladores en `AudioContext.currentTime` con `100 ms` de antelación.
2. **100 % PWA Offline:** Sin archivos `.mp3`/`.wav` externos (toda la síntesis es procedural en memoria) y con `Service Worker` generado por `vite-plugin-pwa`, garantizando instalación en pantalla de inicio en iPadOS sin Xcode ni certificados.
3. **Despliegue Dual:** `vite.config.ts` lee `BASE_PATH` para compilar en `/` (Cloudflare Pages) o `/ictia/` (GitHub Pages).

---

## Desarrollo Local

```bash
npm install
npm run dev      # Servidor local en http://localhost:5173
npm test         # Pruebas unitarias con Vitest
npm run lint     # Verificación ESLint
npm run build    # Compilación TypeScript + Vite + Service Worker
```

### Build para GitHub Pages (subruta `/ictia/`)

```bash
BASE_PATH=/ictia/ npm run build
```

---

## Documentación del Proyecto

* [Resumen Ejecutivo](docs/resumen-ejecutivo.md)
* [Arquitectura y Especificación Técnica](docs/arquitectura-y-especificacion.md)
* [Plan de Desarrollo](docs/plan-de-desarrollo.md)

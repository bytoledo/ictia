# Plan de Desarrollo: Metrónomo Estructural Programable

Este documento detalla las decisiones previas necesarias y el plan paso a paso para construir, probar y desplegar el proyecto hasta tener una PWA lista para ensayo real y portafolio en GitHub.

---

## 1. Decisiones Definidas

1. **Identidad del proyecto y repo:**
   * Nombre del proyecto, repositorio y PWA: **Ictia** (`ictia`).
2. **Stack de herramientas base:**
   * **Vite + React + TypeScript + Vitest** con **Tailwind CSS**.
   * Compresor ligero o Base64URL nativo para URLs compartibles.
3. **Convención musical por defecto:**
   * En compases compuestos (`6/8`, `9/8`, `12/8`), el modo por defecto al crear una sección será **subdivisión en corcheas** (ej. 6 corcheas en `6/8` con acento `3+3`), manteniendo el modo de pulso compuesto (negra con puntillo) seleccionable en el editor.
4. **Identidad visual (Atril / Alto Contraste):**
   * Tema **oscuro de alto contraste** por defecto, con selector a modo claro.
5. **Flujo de ramas y despliegue:**
   * Rama `main` para producción (**Cloudflare Pages** en `/` + **GitHub Pages** en `/ictia/`) y ramas `feat/*` para previews.

---

## 2. Pasos de Implementación

### Paso 0 — Inicialización del Repositorio y CI
* Crear proyecto con **Vite + React + TypeScript**.
* Configurar **Vitest** para pruebas unitarias, **ESLint** y **Prettier**.
* Configurar `vite.config.ts` con soporte para `BASE_PATH` (`/` para Cloudflare Pages, `/<repo>/` para GitHub Pages) y `vite-plugin-pwa`.
* Inicializar Git, `.gitignore` y workflow de **GitHub Actions** (`lint` + `test` + `build`).
* **Entregable:** Repo limpio que compila y pasa CI en blanco.

### Paso 1 — Núcleo Musical y Pruebas Unitarias (`src/core/`)
* Implementar `types.ts` (secciones, métricas, acentos, rampas, *Speed Trainer*, *Gap Click*).
* Implementar `agogic.ts` (tabla bidireccional Agógico ↔ BPM) y `accents.ts` (presets de `5/4`, `7/8`, `6/8`, etc.).
* Implementar `timeline.ts`:
  * Cálculo automático de compases globales (`startMeasure`–`endMeasure`).
  * Generador de *count-in* y expansión de pulsos con interpolación lineal para *accelerando* / *ritardando*.
  * Reglas de ciclo para *Speed Trainer* y silenciamiento para *Gap Click*.
* Implementar `serialization.ts` (exportación/importación `.json` con validación + hash URL).
* Escribir suite de pruebas en `tests/` cubriendo cambios de compás, rampas y bordes.
* **Entregable:** Motor lógico 100 % probado en Node/Vitest antes de tocar audio o UI.

### Paso 2 — Motor de Audio Web Audio API (`src/audio/`)
* Crear `scheduler.worker.ts` (tick cada `25 ms` inmune a *throttling* de UI).
* Crear `soundBank.ts` con síntesis procedural en memoria (3 timbres × 3 niveles de acento).
* Crear `audioEngine.ts` con *Lookahead Scheduler* (`100 ms`), cola de eventos visuales (`VisualBeatQueue`), desbloqueo para iPadOS Safari (`resume()`) y manejo de estado `interrupted/suspended`.
* **Entregable:** Reproducción sin *jitter* verificada en navegador de escritorio y Safari en iPad.

### Paso 3 — Persistencia Local y Puente React (`src/storage/` + Hooks)
* Implementar `db.ts` sobre `IndexedDB` (obras guardadas, última rutina abierta y preferencias).
* Crear `presets.ts` con una obra demo precargada (con cambios de compás y una rampa) para probar en 1 clic.
* Crear `useMetronome.ts` sincronizando el motor de audio con `requestAnimationFrame` para el indicador visual.
* **Entregable:** Estado persistente offline y motor controlable desde React.

### Paso 4 — Interfaz Optimizada para Atril y Split View (`src/ui/`)
* Diseñar layout adaptable desde `320 px` (*Split View* 1/3 junto a forScore) hasta pantalla completa.
* Construir `BeatDisplay` (compás global gigante, indicador visual de pulso/acento, BPM actual).
* Construir `TransportBar` (botones táctiles `>= 48 px`: Play/Stop, Sección Anterior/Siguiente, Reiniciar).
* Construir `SectionList` (arranque directo desde cualquier bloque, reordenar, duplicar) y `SectionEditor` (selector híbrido Agógico/BPM, métrica, acentos interactivos y rampa).
* **Entregable:** Prototipo jugable y usable en ensayo real.

### Paso 5 — Herramientas Avanzadas y Hardware
* Integrar panel de **Speed Trainer** y **Gap Click**.
* Implementar `useWakeLock.ts` (evita bloqueo de pantalla durante reproducción).
* Implementar `useShortcuts.ts` (mapeo configurable de teclas para pedales Bluetooth).
* Construir `ShareModal.tsx` (descargar/cargar `.json` y copiar enlace URL compartible).
* **Entregable:** Funcionalidad completa del MVP.

### Paso 6 — Empaquetado PWA, Pruebas en iPad y Portafolio
* Generar íconos PWA (`192x192`, `512x512`, `apple-touch-icon`) y metadatos iOS (`apple-mobile-web-app-capable`, `status-bar-style`).
* Probar instalación en pantalla de inicio en iPadOS Safari, funcionamiento 100 % offline (modo avión) y *Split View* con lector de partituras.
* Conectar **Cloudflare Pages** (producción en `/`) y **GitHub Pages** (demo en `/<repo>/`).
* Redactar `README.md` final de portafolio con diagrama de arquitectura, capturas en iPad y enlace a la demo en vivo.
* **Entregable:** v1.0 publicada y lista para portafolio.

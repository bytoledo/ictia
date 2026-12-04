# Resumen Ejecutivo: Metrónomo Estructural Programable para iPadOS

## 1. Propósito y Propuesta de Valor
Desarrollo de una aplicación web progresiva (PWA) de metrónomo avanzado, diseñada originalmente para resolver la práctica de repertorio pianístico complejo y escalable a cualquier instrumentista o ensamble.

A diferencia de los metrónomos convencionales de pulso estático, la herramienta funciona como un **secuenciador estructural basado en rangos de compases**, permitiendo mapear una obra completa por secciones con sus propios cambios de métrica, indicaciones agógicas tradicionales (*Andante*, *Allegro*, *Adagio*) y transiciones dinámicas de velocidad.

---

## 2. Arquitectura Funcional (Core Features)

* **Secuenciador por Bloques de Compases:** Configuración encadenada de secciones (ej. c. 1–20 en `4/4` *Andante* → c. 21–60 en `3/4` *Allegro* → c. 61–100 en `6/8` *Adagio*) con cálculo automático de numeración global, arranque directo desde cualquier sección y compases de cuenta previa (*count-in*).
* **Selector Híbrido Agógico / BPM:** Mapeo directo de indicaciones musicales clásicas a rangos estándar de BPM con ajuste fino y soporte para rampas de *accelerando* y *ritardando* interpoladas pulso por pulso.
* **Herramientas de Estudio Avanzado:**
  * Agrupación personalizada de acentos para compases irregulares o compuestos (ej. `5/4` como `3+2`, `7/8` como `2+2+3`).
  * **Speed Trainer:** Incremento progresivo de BPM en bucle sobre un rango de compases.
  * **Gap Click:** Silenciamiento programable de compases para entrenar la estabilidad del pulso interno.
* **UX Optimizada para Atril y Split View:** Interfaz de alto contraste legible a distancia, responsiva para operar en **Split View / Slide Over** junto a lectores de partituras (como forScore), con prevención de bloqueo de pantalla (*Screen Wake Lock API*, iPadOS 16.4+), controles táctiles amplios para operación rápida y soporte opcional para pedales Bluetooth mediante eventos estándar de teclado cuando la app tiene el foco activo.

> **Alcance del MVP:** El diseño prioriza el secuenciador lineal por bloques en primer plano (*foreground* / *Split View*). Elementos como anacrusas, modulaciones métricas automáticas, casillas de repetición y ejecución en segundo plano real (restringida por iPadOS en PWAs) quedan fuera del alcance inicial.

---

## 3. Stack Tecnológico y Estrategia de Despliegue

* **Motor de Audio (Web Audio API):** Implementación de un *Lookahead Scheduler* desacoplado del hilo de renderizado (apoyado en un *Web Worker* para evitar *throttling* de temporizadores), garantizando precisión rítmica a nivel de *sample* mediante síntesis procedural y buffers precargados, con desbloqueo explícito de `AudioContext` por gesto del usuario exigido por iPadOS Safari.
* **Frontend (React + TypeScript):** Arquitectura modular con persistencia local (`IndexedDB`) y serialización de rutinas compartibles entre profesores y alumnos mediante archivos `.json` (obras completas o bibliotecas) y enlaces URL compactos (rutinas breves).
* **Despliegue 100 % PWA Offline (HTTPS):** Distribución inmediata mediante hosting estático (GitHub Pages / Cloudflare Pages / Vercel) sin dependencia de hardware macOS, Xcode ni licencias anuales de Apple Developer. Instalable en pantalla completa desde Safari en iPadOS y operativa 100 % sin conexión mediante *Service Worker*.

---

## 4. Plan de Implementación

| Fase | Entregable | Objetivo y Criterio de Validación |
| :--- | :--- | :--- |
| **Fase 1** | **Motor de Audio + Modelo de Datos** | Validar el *lookahead scheduler* con cambios de compás, acentos irregulares y rampas de tempo en TypeScript, respaldado por pruebas unitarias de cálculo temporal. |
| **Fase 2** | **Prototipo PWA Interactivo** | Construir la interfaz responsiva para iPad (pantalla completa y *Split View*) y desplegar en hosting estático HTTPS con *Service Worker* para pruebas offline en ensayo real. |
| **Fase 3** | **Herramientas de Práctica y Compartir** | Integrar *Speed Trainer*, *Gap Click*, soporte de atajos para pedales Bluetooth y exportación/importación de rutinas (`.json` y URL). |

# Ictia — Metrónomo Estructural Programable

Aplicación web progresiva (PWA) de metrónomo estructural por bloques de compases, optimizada para iPadOS y *Split View* junto a lectores de partituras.

## Stack

* **Frontend:** React + TypeScript + Vite + Tailwind CSS
* **Audio:** Web Audio API (*Lookahead Scheduler* + *Web Worker*)
* **PWA:** `vite-plugin-pwa` (offline-first, instalable en iPadOS Safari)
* **Pruebas:** Vitest

## Scripts

```bash
npm run dev      # Servidor de desarrollo
npm run lint     # ESLint
npm test         # Pruebas unitarias (Vitest)
npm run build    # Compilación TypeScript + Vite + Service Worker
```

## Documentación

* [Resumen Ejecutivo](docs/resumen-ejecutivo.md)
* [Arquitectura y Especificación](docs/arquitectura-y-especificacion.md)
* [Plan de Desarrollo](docs/plan-de-desarrollo.md)

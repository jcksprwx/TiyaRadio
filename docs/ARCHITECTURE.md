# Tiya Radio Architecture

## Overview

Tiya Radio separates UI presentation, state management, audio playback, local persistence, radio directory adapters, and edge API functions:

- **UI & Routing (`src/app/`, `src/components/`, `src/features/`)**: React 18 + React Router with route-level code splitting and lazy-loaded Three.js 3D globe.
- **State (`src/stores/`)**: Zustand stores (`playerStore`, `globeStore`, `favoritesStore`, `settingsStore`, `discoveryStore`) paired with TanStack Query for server state caching.
- **Audio Engine (`src/services/audio/audioEngine.ts`)**: Singleton HTML5 `<audio>` + `hls.js` controller independent of React component lifecycles, ensuring uninterrupted playback across routes.
- **Persistence (`src/services/cache/indexedDb.ts`)**: IndexedDB (`idb`) stores favourites, listening history, station metadata cache, health records, and user settings.
- **Providers (`src/services/providers/`)**: Replaceable `IRadioProvider` adapters (`RadioBrowserProvider`, `RadioGardenProvider`) normalized into a unified `RadioStation` model.
- **Edge API (`functions/`)**: Cloudflare Pages Functions with edge caching, parameter sanitization, and security headers.
